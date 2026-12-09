// Supabase integration adapter for Lost & Found Detective
// Uses dynamic import of @supabase/supabase-js only when SUPABASE_URL and SUPABASE_ANON_KEY are configured.
// Never embeds service-role keys.

let clientPromise = null;
let cachedConfig = null;

async function resolveConfig() {
  if (cachedConfig) return cachedConfig;

  const winCfg = window.__SUPABASE_CONFIG__;
  if (winCfg?.SUPABASE_URL && winCfg?.SUPABASE_ANON_KEY) {
    cachedConfig = {
      url: String(winCfg.SUPABASE_URL).trim(),
      anonKey: String(winCfg.SUPABASE_ANON_KEY).trim()
    };
    return cachedConfig;
  }

  try {
    const mod = await import("./config.js");
    const cfg = mod?.SUPABASE_CONFIG;
    if (
      cfg?.SUPABASE_URL &&
      cfg?.SUPABASE_ANON_KEY &&
      !cfg.SUPABASE_URL.includes("YOUR_PROJECT_REF")
    ) {
      cachedConfig = {
        url: String(cfg.SUPABASE_URL).trim(),
        anonKey: String(cfg.SUPABASE_ANON_KEY).trim()
      };
      return cachedConfig;
    }
  } catch (e) {
    // src/config.js is optional; stay in Demo Mode when absent
  }

  cachedConfig = { url: "", anonKey: "" };
  return cachedConfig;
}

export async function isSupabaseConfigured() {
  const cfg = await resolveConfig();
  return Boolean(cfg.url && cfg.anonKey);
}

export function consumeOAuthCallbackError() {
  try {
    const searchParams = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const err = searchParams.get("error_description") || hashParams.get("error_description") || searchParams.get("error") || hashParams.get("error");
    if (err) {
      const cleanUrl = window.location.origin + window.location.pathname;
      window.history.replaceState({}, document.title, cleanUrl);
      return decodeURIComponent(err.replace(/\+/g, " "));
    }
  } catch (e) {}
  return "";
}

export async function getAuthProviderStatus() {
  const cfg = await resolveConfig();
  if (!cfg.url || !cfg.anonKey) {
    return { checked: false, googleEnabled: false, phoneEnabled: false, smsProvider: "" };
  }
  try {
    const res = await fetch(`${cfg.url}/auth/v1/settings`, {
      headers: { apikey: cfg.anonKey }
    });
    if (!res.ok) {
      return { checked: true, googleEnabled: false, phoneEnabled: false, smsProvider: "", error: `HTTP ${res.status}` };
    }
    const data = await res.json();
    return {
      checked: true,
      googleEnabled: Boolean(data?.external?.google),
      phoneEnabled: Boolean(data?.external?.phone),
      smsProvider: data?.sms_provider || ""
    };
  } catch (err) {
    return { checked: true, googleEnabled: false, phoneEnabled: false, smsProvider: "", error: err?.message || "Network error" };
  }
}

export async function getSupabaseClient() {
  const cfg = await resolveConfig();
  if (!cfg.url || !cfg.anonKey) return null;

  if (!clientPromise) {
    clientPromise = import("https://esm.sh/@supabase/supabase-js@2").then(({ createClient }) =>
      createClient(cfg.url, cfg.anonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true
        }
      })
    );
  }
  return clientPromise;
}

export async function getActiveSessionProfile() {
  const supabase = await getSupabaseClient();
  if (!supabase) return null;

  const { data: sessionData, error: sessionErr } = await supabase.auth.getSession();
  if (sessionErr || !sessionData?.session?.user) return null;

  const authUser = sessionData.session.user;
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, email, phone, role, campus")
    .eq("id", authUser.id)
    .maybeSingle();

  return {
    id: authUser.id,
    name: profile?.full_name || authUser.user_metadata?.full_name || authUser.email || authUser.phone || "Campus Member",
    identifier: authUser.email || authUser.phone || "Supabase User",
    provider: authUser.app_metadata?.provider === "google" ? "Google (Supabase)" : "Phone OTP (Supabase)",
    role: profile?.role === "staff" || profile?.role === "admin" ? "Campus Staff / Finder Reviewer" : "Student",
    isStaff: profile?.role === "staff" || profile?.role === "admin",
    isSupabase: true,
    campus: profile?.campus || "north"
  };
}

export async function signInWithGoogleSupabase() {
  const supabase = await getSupabaseClient();
  if (!supabase) throw new Error("Supabase is not configured.");
  const redirectTo = window.location.origin + window.location.pathname;
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo,
      queryParams: { prompt: "select_account" }
    }
  });
  if (error) throw error;
}

export async function sendPhoneOtpSupabase(phoneE164) {
  const supabase = await getSupabaseClient();
  if (!supabase) throw new Error("Supabase is not configured.");
  const { error } = await supabase.auth.signInWithOtp({ phone: phoneE164 });
  if (error) throw error;
}

export async function verifyPhoneOtpSupabase(phoneE164, token) {
  const supabase = await getSupabaseClient();
  if (!supabase) throw new Error("Supabase is not configured.");
  const { data, error } = await supabase.auth.verifyOtp({
    phone: phoneE164,
    token,
    type: "sms"
  });
  if (error) throw error;
  return data;
}

export async function signOutSupabase() {
  const supabase = await getSupabaseClient();
  if (!supabase) return;
  await supabase.auth.signOut();
}

export async function uploadPrivateItemPhoto(userId, file) {
  const supabase = await getSupabaseClient();
  if (!supabase || !file) return { path: null, signedUrl: "" };

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const path = `${userId}/${Date.now()}-${safeName}`;
  const { error } = await supabase.storage.from("item-photos").upload(path, file, {
    cacheControl: "3600",
    upsert: false
  });
  if (error) throw error;

  const { data: signed } = await supabase.storage.from("item-photos").createSignedUrl(path, 3600);
  return { path, signedUrl: signed?.signedUrl || "" };
}

export async function createReportSupabase(reportPayload, file) {
  const supabase = await getSupabaseClient();
  if (!supabase) return null;

  const { data: sessionData } = await supabase.auth.getSession();
  const userId = sessionData?.session?.user?.id;
  if (!userId) throw new Error("Sign in required to submit a report to Supabase.");

  let photoPath = null;
  let signedUrl = "";
  if (file) {
    const uploaded = await uploadPrivateItemPhoto(userId, file);
    photoPath = uploaded.path;
    signedUrl = uploaded.signedUrl;
  }

  const { data: inserted, error: rptErr } = await supabase
    .from("reports")
    .insert({
      reporter_id: userId,
      type: reportPayload.type,
      title: reportPayload.title,
      category: reportPayload.category,
      description: reportPayload.description,
      distinguishing_public: reportPayload.distinguishingPublic || "",
      campus: reportPayload.campus,
      building: reportPayload.building,
      reported_date: reportPayload.date,
      time_window: reportPayload.timeWindow,
      photo_path: photoPath,
      gps_lat: reportPayload.gpsLat ?? null,
      gps_lng: reportPayload.gpsLng ?? null
    })
    .select()
    .single();

  if (rptErr) throw rptErr;

  const { error: privErr } = await supabase.from("report_private_details").insert({
    report_id: inserted.id,
    reporter_id: userId,
    private_verification_truth: reportPayload.privateVerificationTruth,
    contact_preference: reportPayload.contactPreference,
    private_contact: sessionData.session.user.email || sessionData.session.user.phone || ""
  });
  if (privErr) throw privErr;

  return { inserted, signedUrl };
}

export async function submitVerificationResponsesSupabase(matchId, questionAnswers) {
  const supabase = await getSupabaseClient();
  if (!supabase) return;

  const { data: sessionData } = await supabase.auth.getSession();
  const userId = sessionData?.session?.user?.id;
  if (!userId) return;

  const rows = Object.entries(questionAnswers).map(([questionId, answerText]) => ({
    match_id: matchId,
    question_id: questionId,
    claimant_id: userId,
    answer_text: answerText
  }));

  if (rows.length > 0) {
    const { error } = await supabase.from("verification_responses").insert(rows);
    if (error) throw error;
  }

  await supabase
    .from("matches")
    .update({ verification_status: "Under review" })
    .eq("id", matchId);
}

export async function fetchLiveCampusData(currentUserId, isStaff = false) {
  const supabase = await getSupabaseClient();
  if (!supabase) throw new Error("Supabase is not configured.");

  const { data: reportRows, error: rptErr } = await supabase
    .from("reports")
    .select("id, case_code, reporter_id, type, title, category, description, distinguishing_public, campus, building, reported_date, time_window, status, photo_path, gps_lat, gps_lng, created_at")
    .order("created_at", { ascending: false });

  if (rptErr) throw rptErr;

  const reports = await Promise.all(
    (reportRows || []).map(async (row) => {
      let signedUrl = "";
      if (row.photo_path && (row.reporter_id === currentUserId || isStaff)) {
        try {
          const { data: signed } = await supabase.storage
            .from("item-photos")
            .createSignedUrl(row.photo_path, 3600);
          signedUrl = signed?.signedUrl || "";
        } catch (e) {}
      }

      return {
        id: row.case_code || row.id,
        dbId: row.id,
        type: row.type,
        title: row.title,
        category: row.category,
        description: row.description,
        distinguishingPublic: row.distinguishing_public || "",
        privateVerificationTruth: "",
        campus: row.campus,
        building: row.building,
        date: row.reported_date,
        timeWindow: row.time_window,
        status: row.status,
        artKey: "backpack",
        imageDataUrl: signedUrl,
        contactPreference: "In-app campus messaging only",
        privateContact: "Protected",
        reporterId: row.reporter_id,
        reporterName: row.reporter_id === currentUserId ? "You" : "Campus Member",
        createdAt: row.created_at
      };
    })
  );

  const { data: matchRows } = await supabase
    .from("matches")
    .select("id, case_code, lost_report_id, found_report_id, confidence, reasons, signals, verification_status, reviewer_notes, created_at")
    .order("created_at", { ascending: false });

  const { data: handoffRows } = await supabase
    .from("handoffs")
    .select("match_id, pickup_location, pickup_window, confirmed, returned, returned_at");

  const handoffByMatch = new Map((handoffRows || []).map((h) => [h.match_id, h]));
  const reportByDbId = new Map(reports.map((r) => [r.dbId, r]));

  const matches = (matchRows || []).map((m) => {
    const h = handoffByMatch.get(m.id);
    const lostR = reportByDbId.get(m.lost_report_id);
    const foundR = reportByDbId.get(m.found_report_id);
    return {
      id: m.case_code || m.id,
      dbId: m.id,
      lostReportId: lostR?.id || m.lost_report_id,
      foundReportId: foundR?.id || m.found_report_id,
      confidence: m.confidence,
      reasons: m.reasons || [],
      signals: m.signals || { visual: 70, description: 70, time: 70, location: 70 },
      verificationStatus: m.verification_status,
      returned: Boolean(h?.returned),
      returnedAt: h?.returned_at || "",
      questions: [
        { id: "q1", prompt: "Describe a concealed mark, inner label, or distinguishing detail not visible publicly." }
      ],
      submittedAnswers: null,
      reviewerNotes: m.reviewer_notes || "",
      handoff: h
        ? {
            locationId: "lib-desk",
            locationName: h.pickup_location,
            window: h.pickup_window,
            confirmed: Boolean(h.confirmed)
          }
        : null,
      timeline: [
        { role: "Intake agent", status: "Completed", summary: "Report logged in Supabase.", timestamp: "Synced" },
        { role: "Matching agent", status: "Completed", summary: `Scored ${m.confidence}% candidate.`, timestamp: "Synced" },
        { role: "Verification agent", status: m.verification_status === "Verified" ? "Completed" : "Active", summary: `Status: ${m.verification_status}`, timestamp: "Synced" },
        { role: "Coordination agent", status: h?.returned ? "Completed" : "Waiting", summary: h?.confirmed ? `Pickup: ${h.pickup_location}` : "Pending verification", timestamp: "Synced" }
      ]
    };
  });

  return { reports, matches };
}

export async function subscribeToLiveReports(onChange) {
  const supabase = await getSupabaseClient();
  if (!supabase) return null;
  const channel = supabase
    .channel("live-campus-reports")
    .on("postgres_changes", { event: "*", schema: "public", table: "reports" }, () => {
      onChange();
    })
    .subscribe();
  return channel;
}

export async function updateMatchDecisionSupabase(matchId, status, reviewerNotes) {
  const supabase = await getSupabaseClient();
  if (!supabase) return;
  const { error } = await supabase
    .from("matches")
    .update({
      verification_status: status,
      reviewer_notes: reviewerNotes || ""
    })
    .eq("id", matchId);
  if (error) throw error;
}

export async function upsertHandoffSupabase(matchId, handoff) {
  const supabase = await getSupabaseClient();
  if (!supabase) return;
  const { error } = await supabase
    .from("handoffs")
    .upsert(
      {
        match_id: matchId,
        pickup_location: handoff.locationName,
        pickup_window: handoff.window,
        confirmed: Boolean(handoff.confirmed),
        returned: Boolean(handoff.returned),
        returned_at: handoff.returned ? new Date().toISOString() : null
      },
      { onConflict: "match_id" }
    );
  if (error) throw error;
}
