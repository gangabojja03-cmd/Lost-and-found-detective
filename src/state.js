import { BUILDINGS, createInitialData, findNearestBuilding, PICKUP_LOCATIONS } from "./data.js";
import { findPotentialMatchesForReport, runIntakeCheck } from "./matching.js";
import {
  consumeOAuthCallbackError,
  createReportSupabase,
  getActiveSessionProfile,
  getAuthProviderStatus,
  getSupabaseClient,
  isSupabaseConfigured,
  sendPhoneOtpSupabase,
  signInWithEmailSupabase,
  signInWithGoogleSupabase,
  signOutSupabase,
  signUpWithEmailSupabase,
  submitVerificationResponsesSupabase,
  updateMatchDecisionSupabase,
  upsertHandoffSupabase,
  verifyPhoneOtpSupabase
} from "./supabase.js";

const STORAGE_KEY = "lfd_app_state_v1";
const THEME_KEY = "lfd_theme";

function loadSavedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (e) {
    // Ignore storage read errors
  }
  return null;
}

function saveState(state) {
  try {
    const serializable = {
      theme: state.theme,
      user: state.user,
      selectedCampus: state.selectedCampus,
      reports: state.reports,
      matches: state.matches,
      notifications: state.notifications,
      reviewerMode: state.reviewerMode,
      currentLocation: state.currentLocation
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(serializable));
    localStorage.setItem(THEME_KEY, state.theme);
  } catch (e) {
    // Ignore storage write errors
  }
}

export function createStore() {
  const initial = createInitialData();
  const saved = loadSavedState();

  const state = {
    theme: (saved && (saved.theme === "dark" || saved.theme === "sky"))
      ? saved.theme
      : (localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "sky"),
    user: saved?.user || null,
    selectedCampus: saved?.selectedCampus || "all",
    reports: saved?.reports || initial.reports,
    matches: saved?.matches || initial.matches,
    notifications: saved?.notifications || initial.notifications,
    reviewerMode: Boolean(saved?.reviewerMode),
    currentLocation: saved?.currentLocation || {
      status: "ready", // "idle" | "locating" | "ready" | "error"
      source: "demo",  // "gps" | "demo"
      lat: 37.4275,
      lng: -122.1697,
      accuracyMeters: 18,
      nearestBuilding: "Main Library",
      nearestCampus: "north",
      distanceMeters: 18,
      note: "Campus Demo GPS (Click Detect GPS for live browser location)",
      updatedAt: "Just now"
    },
    isScanning: false,
    liveTickerIndex: 0,
    liveTickerMessages: [
      "Intake agent: 100% completeness check active on Main Library & Science Quad reports",
      "Matching agent (Demo): Live radar comparing visual, text, time & GPS proximity",
      "Verification agent: Concealed ownership clues locked & hidden from public listings",
      "Coordination agent: Public campus handoff desks open at Library & Student Union"
    ],

    // Ephemeral UI state
    activeView: "dashboard", // "dashboard" | "report" | "matches" | "history"
    reportPresetType: "lost",
    reportSubmissionResult: null,
    selectedMatchId: saved?.matches?.[0]?.id || initial.matches[0].id,
    selectedReportModalId: null,
    showNotifications: false,
    showProfileMenu: false,
    filters: {
      search: "",
      category: "all",
      dateRange: "all",
      location: "all",
      status: "all",
      matchStrength: "all"
    },
    // Login UI state
    supabaseConfigured: false,
    providerStatus: { checked: false, googleEnabled: false, phoneEnabled: false, smsProvider: "" },
    authMode: "signin", // "signin" | "signup"
    authEmail: "",
    authPassword: "",
    authFullName: "",
    authTab: "google", // legacy fallback
    authLoading: false,
    authError: "",
    authSuccess: "",
    googleEmail: "alex.rivera@campus.edu",
    phoneCountry: "+1",
    phoneNumber: "",
    otpSent: false,
    demoOtpCode: "482910",
    otpInput: ""
  };

  document.documentElement.setAttribute("data-theme", state.theme);

  const listeners = new Set();

  function notify() {
    saveState(state);
    listeners.forEach((fn) => fn(state));
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function showToast(message) {
    const region = document.getElementById("toast-region");
    if (!region) return;
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = message;
    region.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, 3600);
  }

  function toggleTheme() {
    state.theme = state.theme === "sky" ? "dark" : "sky";
    document.documentElement.setAttribute("data-theme", state.theme);
    notify();
    showToast(`Switched to ${state.theme === "sky" ? "Sky Blue" : "Dark"} theme`);
  }

  function setCampus(campusId) {
    state.selectedCampus = campusId;
    notify();
    if (state.supabaseConfigured) {
      const updated = state.matches.find((m) => m.id === matchId);
      if (updated) {
        updateMatchDecisionSupabase(matchId, updated.verificationStatus, updated.reviewerNotes).catch(() => {});
      }
    }
  }

  function setView(view, options = {}) {
    state.activeView = view;
    state.showNotifications = false;
    state.showProfileMenu = false;
    if (options.reportType) {
      state.reportPresetType = options.reportType;
      state.reportSubmissionResult = null;
    }
    if (options.matchId) {
      state.selectedMatchId = options.matchId;
    }
    notify();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function updateFilter(key, value) {
    state.filters[key] = value;
    notify();
    if (state.supabaseConfigured) {
      const updated = state.matches.find((m) => m.id === matchId);
      if (updated) {
        updateMatchDecisionSupabase(matchId, updated.verificationStatus, updated.reviewerNotes).catch(() => {});
      }
    }
  }

  function clearFilters() {
    state.filters = {
      search: "",
      category: "all",
      dateRange: "all",
      location: "all",
      status: "all",
      matchStrength: "all"
    };
    notify();
    if (state.supabaseConfigured) {
      const updated = state.matches.find((m) => m.id === matchId);
      if (updated) {
        updateMatchDecisionSupabase(matchId, updated.verificationStatus, updated.reviewerNotes).catch(() => {});
      }
    }
  }

  async function loginWithEmail(emailInput, passwordInput) {
    const email = (emailInput || "").trim();
    const password = passwordInput || "";
    state.authError = "";
    state.authSuccess = "";
    state.authEmail = email;

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      state.authError = "Please enter a valid email address.";
      notify();
      return;
    }
    if (password.length < 6) {
      state.authError = "Password must be at least 6 characters.";
      notify();
      return;
    }

    if (state.supabaseConfigured) {
      state.authLoading = true;
      notify();
      try {
        await signInWithEmailSupabase(email, password);
        const profile = await getActiveSessionProfile();
        state.authLoading = false;
        state.user = profile || {
          id: "supabase-user",
          name: email.split("@")[0],
          identifier: email,
          provider: "Email & Password (Supabase)",
          role: "Student",
          isSupabase: true
        };
        state.authPassword = "";
        state.activeView = "dashboard";
        notify();
        window.scrollTo({ top: 0, behavior: "auto" });
        showToast("Signed in via Supabase");
      } catch (err) {
        state.authLoading = false;
        state.authError = err?.message || "Invalid email or password.";
        notify();
      }
      return;
    }

    // Demo fallback when Supabase is not configured
    state.authLoading = true;
    notify();
    setTimeout(() => {
      state.authLoading = false;
      state.user = {
        id: "demo-user",
        name: email.split("@")[0],
        identifier: email,
        provider: "Email & Password (Demo)",
        role: "Student"
      };
      state.authPassword = "";
      state.activeView = "dashboard";
      notify();
      window.scrollTo({ top: 0, behavior: "auto" });
      showToast("Signed in (Demo Mode)");
    }, 450);
  }

  async function signUpWithEmail(emailInput, passwordInput, fullNameInput = "") {
    const email = (emailInput || "").trim();
    const password = passwordInput || "";
    const fullName = (fullNameInput || "").trim();
    state.authError = "";
    state.authSuccess = "";
    state.authEmail = email;
    state.authFullName = fullName;

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      state.authError = "Please enter a valid email address.";
      notify();
      return;
    }
    if (password.length < 6) {
      state.authError = "Password must be at least 6 characters.";
      notify();
      return;
    }

    if (state.supabaseConfigured) {
      state.authLoading = true;
      notify();
      try {
        const data = await signUpWithEmailSupabase(email, password, fullName);
        state.authLoading = false;
        if (data?.session) {
          const profile = await getActiveSessionProfile();
          state.user = profile || {
            id: data.user.id,
            name: fullName || email.split("@")[0],
            identifier: email,
            provider: "Email & Password (Supabase)",
            role: "Student",
            isSupabase: true
          };
          state.authPassword = "";
          state.activeView = "dashboard";
          notify();
          window.scrollTo({ top: 0, behavior: "auto" });
          showToast("Account created & signed in!");
        } else {
          state.authSuccess = "Account created! Check your email inbox to confirm your address, then sign in.";
          state.authMode = "signin";
          state.authPassword = "";
          notify();
        }
      } catch (err) {
        state.authLoading = false;
        state.authError = err?.message || "Could not create account.";
        notify();
      }
      return;
    }

    await loginWithEmail(email, password);
  }

  async function loginDemoGoogle(emailInput) {
    if (state.supabaseConfigured) {
      state.authError = "";
      state.authLoading = true;
      notify();
      try {
        await signInWithGoogleSupabase();
      } catch (err) {
        state.authLoading = false;
        state.authError = err?.message || "Supabase Google OAuth sign-in failed.";
        notify();
      }
      return;
    }

    const email = (emailInput || "").trim();
    state.authError = "";
    state.authSuccess = "";
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      state.authError = "Please enter a valid Gmail or university email address.";
      notify();
      return;
    }

    state.authLoading = true;
    notify();

    setTimeout(() => {
      state.authLoading = false;
      if (email.toLowerCase().includes("error")) {
        state.authError = "Demo Google Sign-In simulated an authorization error. Try another address (e.g., alex.rivera@campus.edu).";
        notify();
        return;
      }
      const localPart = email.split("@")[0].replace(/[._]/g, " ");
      const displayName = localPart
        .split(" ")
        .filter(Boolean)
        .map((s) => s[0].toUpperCase() + s.slice(1))
        .join(" ") || "Campus User";

      state.authSuccess = `Demo Google sign-in ready for ${email}. Entering dashboard...`;
      notify();

      setTimeout(() => {
        state.user = {
          id: "demo-user",
          name: displayName,
          identifier: email,
          provider: "Google (Demo)",
          role: "Student"
        };
        state.authSuccess = "";
        state.activeView = "dashboard";
        notify();
        window.scrollTo({ top: 0, behavior: "auto" });
        showToast("Signed in (Demo Mode)");
      }, 450);
    }, 550);
  }

  async function sendDemoOtp(country, phone) {
    const digits = (phone || "").replace(/\D/g, "");
    state.authError = "";
    state.authSuccess = "";
    state.phoneCountry = country;
    state.phoneNumber = phone;

    if (digits.length < 7 || digits.length > 15) {
      state.authError = "Enter a valid phone number (7–15 digits) to receive a verification code.";
      notify();
      return;
    }

    if (state.supabaseConfigured) {
      state.authLoading = true;
      notify();
      try {
        await sendPhoneOtpSupabase(`${country}${digits}`);
        state.authLoading = false;
        state.otpSent = true;
        state.authSuccess = `Verification code sent via Supabase SMS to ${country}${digits}.`;
        notify();
      } catch (err) {
        state.authLoading = false;
        state.authError = err?.message || "Failed to send SMS OTP via Supabase.";
        notify();
      }
      return;
    }

    state.authLoading = true;
    notify();

    setTimeout(() => {
      state.authLoading = false;
      state.otpSent = true;
      state.demoOtpCode = "482910";
      state.authSuccess = `Demo SMS code sent to ${country} ${phone}. Use demo code 482910 below.`;
      notify();
    }, 550);
  }

  async function verifyDemoOtp(code) {
    const trimmed = (code || "").trim();
    state.authError = "";
    state.authSuccess = "";

    if (!/^\d{6}$/.test(trimmed)) {
      state.authError = "Please enter the 6-digit verification code.";
      notify();
      return;
    }

    if (state.supabaseConfigured) {
      state.authLoading = true;
      notify();
      try {
        const digits = (state.phoneNumber || "").replace(/\D/g, "");
        await verifyPhoneOtpSupabase(`${state.phoneCountry}${digits}`, trimmed);
        const profile = await getActiveSessionProfile();
        state.authLoading = false;
        state.user = profile || {
          id: "supabase-user",
          name: "Campus Member",
          identifier: `${state.phoneCountry}${digits}`,
          provider: "Phone OTP (Supabase)",
          role: "Student"
        };
        state.otpSent = false;
        state.otpInput = "";
        state.activeView = "dashboard";
        notify();
        window.scrollTo({ top: 0, behavior: "auto" });
        showToast("Signed in via Supabase Phone OTP");
      } catch (err) {
        state.authLoading = false;
        state.authError = err?.message || "Invalid or expired OTP code.";
        notify();
      }
      return;
    }

    state.authLoading = true;
    notify();

    setTimeout(() => {
      state.authLoading = false;
      if (trimmed !== state.demoOtpCode) {
        state.authError = `Verification code "${trimmed}" did not match. Enter demo code ${state.demoOtpCode}.`;
        notify();
        return;
      }
      state.authSuccess = "Phone verification succeeded (Demo). Entering dashboard...";
      notify();

      setTimeout(() => {
        state.user = {
          id: "demo-user",
          name: "Campus Member",
          identifier: `${state.phoneCountry} ${state.phoneNumber}`,
          provider: "Phone OTP (Demo)",
          role: "Student"
        };
        state.authSuccess = "";
        state.otpSent = false;
        state.otpInput = "";
        state.activeView = "dashboard";
        notify();
        window.scrollTo({ top: 0, behavior: "auto" });
        showToast("Phone verified (Demo Mode)");
      }, 450);
    }, 500);
  }

  async function signOut() {
    if (state.supabaseConfigured) {
      try {
        await signOutSupabase();
      } catch (e) {}
    }
    state.user = null;
    state.showProfileMenu = false;
    state.showNotifications = false;
    state.authError = "";
    state.authSuccess = "";
    state.otpSent = false;
    notify();
    showToast("Signed out of demo session");
  }

  function toggleReviewerMode() {
    state.reviewerMode = !state.reviewerMode;
    if (state.user) {
      state.user.role = state.reviewerMode ? "Campus Staff / Finder Reviewer" : "Student";
    }
    notify();
    showToast(
      state.reviewerMode
        ? "Private Reviewer Mode enabled (Finder / Campus Staff view)"
        : "Switched back to Standard Student view"
    );
  }

  function detectCurrentLocation(onDetected) {
    state.currentLocation.status = "locating";
    state.currentLocation.note = "Requesting live GPS fix...";
    notify();

    if (!navigator.geolocation) {
      setDemoLocation("Science & Engineering Hall", "Browser geolocation unavailable — snapped to Demo Campus GPS", onDetected);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude, accuracy } = pos.coords;
        const { building, distanceMeters } = findNearestBuilding(latitude, longitude);
        const nowLabel = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
        const offCampus = distanceMeters > 5000;

        state.currentLocation = {
          status: "ready",
          source: "gps",
          lat: Number(latitude.toFixed(5)),
          lng: Number(longitude.toFixed(5)),
          accuracyMeters: Math.round(accuracy || 25),
          nearestBuilding: building.id,
          nearestCampus: building.campus,
          distanceMeters: offCampus ? 35 : distanceMeters,
          note: offCampus
            ? `Live GPS (${latitude.toFixed(4)}, ${longitude.toFixed(4)}) — mapped to ${building.id} zone`
            : `Live GPS fixed within ${Math.round(accuracy || 20)}m of ${building.id}`,
          updatedAt: nowLabel
        };
        notify();
        if (typeof onDetected === "function") onDetected(state.currentLocation);
        showToast(`Current location updated: ${building.id}`);
      },
      () => {
        setDemoLocation("Science & Engineering Hall", "GPS permission declined — using Demo Campus GPS near Science Hall", onDetected);
      },
      { enableHighAccuracy: true, timeout: 6000, maximumAge: 15000 }
    );
  }

  function setDemoLocation(buildingId, customNote = "", onDetected = null) {
    const b = BUILDINGS.find((item) => item.id === buildingId) || BUILDINGS[0];
    const nowLabel = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    state.currentLocation = {
      status: "ready",
      source: "demo",
      lat: b.lat,
      lng: b.lng,
      accuracyMeters: 15,
      nearestBuilding: b.id,
      nearestCampus: b.campus,
      distanceMeters: 22,
      note: customNote || `Simulated Campus GPS near ${b.id}`,
      updatedAt: nowLabel
    };
    notify();
    if (typeof onDetected === "function") onDetected(state.currentLocation);
    showToast(`Current location set near ${b.id}`);
  }

  function runLiveScan() {
    if (state.isScanning) return;
    state.isScanning = true;
    notify();
    setTimeout(() => {
      state.isScanning = false;
      state.liveTickerIndex = (state.liveTickerIndex + 1) % state.liveTickerMessages.length;
      notify();
      showToast("Live campus radar scan complete (Demo)");
    }, 1100);
  }

  async function submitReport(formData, file = null) {
    let supabaseRecord = null;
    if (state.supabaseConfigured) {
      try {
        supabaseRecord = await createReportSupabase(formData, file);
      } catch (err) {
        showToast(`Supabase sync warning: ${err?.message || "saved locally"}`);
      }
    }

    const id = supabaseRecord?.inserted?.case_code || `RPT-${Math.floor(1050 + Math.random() * 8900)}`;
    const newReport = {
      id,
      type: formData.type,
      title: formData.title.trim(),
      category: formData.category,
      description: formData.description.trim(),
      distinguishingPublic: formData.distinguishingPublic.trim(),
      privateVerificationTruth: formData.privateVerificationTruth.trim(),
      campus: formData.campus,
      building: formData.building,
      date: formData.date,
      timeWindow: formData.timeWindow,
      status: "Open",
      artKey: formData.artKey || "backpack",
      imageDataUrl: supabaseRecord?.signedUrl || formData.imageDataUrl || "",
      contactPreference: formData.contactPreference,
      privateContact: state.user?.identifier ? `${state.user.identifier} (hidden)` : "Masked account",
      reporterId: state.user?.id || "demo-user",
      reporterName: state.user?.name || "Campus User",
      createdAt: new Date().toISOString()
    };

    const intake = runIntakeCheck(newReport);
    const newMatches = findPotentialMatchesForReport(newReport, state.reports);

    if (newMatches.length > 0) {
      newReport.status = "Open";
      state.matches = [...newMatches, ...state.matches];
      state.selectedMatchId = newMatches[0].id;

      state.notifications.unshift({
        id: `NTF-${Date.now()}`,
        category: "Possible Matches",
        title: `${newMatches.length} potential match${newMatches.length > 1 ? "es" : ""} found for ${newReport.title}`,
        body: `Demo Matching agent scored top candidate at ${newMatches[0].confidence}%. Review to verify ownership.`,
        matchId: newMatches[0].id,
        time: "Just now",
        unread: true
      });
    } else {
      state.notifications.unshift({
        id: `NTF-${Date.now()}`,
        category: "Possible Matches",
        title: `Report ${newReport.id} logged by Intake agent`,
        body: `No high-confidence match yet for ${newReport.title}. Matching agent will continue monitoring new reports.`,
        matchId: null,
        time: "Just now",
        unread: true
      });
    }

    state.reports = [newReport, ...state.reports];
    state.reportSubmissionResult = {
      report: newReport,
      intake,
      discoveredMatches: newMatches
    };
    notify();
    showToast(`Report ${newReport.id} submitted!`);
  }

  function submitVerificationAnswers(matchId, answersMap) {
    const match = state.matches.find((m) => m.id === matchId);
    if (!match) return;

    const nowLabel = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    match.submittedAnswers = {
      ...answersMap,
      submittedAt: `Today, ${nowLabel}`,
      claimantAlias: `${state.user?.name || "Student"} (Masked ID)`
    };
    match.verificationStatus = "Under review";

    const lostR = state.reports.find((r) => r.id === match.lostReportId);
    const foundR = state.reports.find((r) => r.id === match.foundReportId);
    if (lostR) lostR.status = "Under Review";
    if (foundR) foundR.status = "Under Review";

    const verStep = match.timeline.find((t) => t.role === "Verification agent");
    if (verStep) {
      verStep.status = "Active";
      verStep.summary = "Received claimant answers privately and queued them for finder/staff review.";
      verStep.timestamp = `Today, ${nowLabel}`;
    }

    state.notifications.unshift({
      id: `NTF-${Date.now()}`,
      category: "Verification Requests",
      title: `Verification answers submitted for ${lostR?.title || match.id}`,
      body: "Finder or campus staff can now review answers privately (toggle Reviewer Mode to test).",
      matchId: match.id,
      time: "Just now",
      unread: true
    });

    notify();
    if (state.supabaseConfigured) {
      submitVerificationResponsesSupabase(matchId, answersMap).catch(() => {});
    }
    showToast("Verification answers submitted privately for review");
  }

  function reviewMatchDecision(matchId, decision, note = "") {
    const match = state.matches.find((m) => m.id === matchId);
    if (!match) return;
    const nowLabel = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    const lostR = state.reports.find((r) => r.id === match.lostReportId);
    const foundR = state.reports.find((r) => r.id === match.foundReportId);

    if (decision === "verify") {
      match.verificationStatus = "Verified";
      match.reviewerNotes = note || "Verified by human reviewer after inspecting concealed item details.";
      if (lostR) lostR.status = "Verified";
      if (foundR) foundR.status = "Verified";
      if (!match.handoff) {
        const campusLoc = PICKUP_LOCATIONS.find((l) => l.campus === (foundR?.campus || "north")) || PICKUP_LOCATIONS[0];
        match.handoff = {
          locationId: campusLoc.id,
          locationName: campusLoc.name,
          window: "Today, 2:00 PM – 4:00 PM",
          confirmed: false
        };
      }
      const verStep = match.timeline.find((t) => t.role === "Verification agent");
      if (verStep) {
        verStep.status = "Completed";
        verStep.summary = "Human reviewer approved ownership answers and confirmed match.";
        verStep.timestamp = `Today, ${nowLabel}`;
      }
      const coordStep = match.timeline.find((t) => t.role === "Coordination agent");
      if (coordStep) {
        coordStep.status = "Active";
        coordStep.summary = "Safe public pickup locations and time windows are now ready.";
        coordStep.timestamp = `Today, ${nowLabel}`;
      }

      state.notifications.unshift({
        id: `NTF-${Date.now()}`,
        category: "Pickup Updates",
        title: `Ownership Verified: ${lostR?.title || match.id}`,
        body: "Select a safe campus pickup desk and time window in the Handoff Panel.",
        matchId: match.id,
        time: "Just now",
        unread: true
      });
      showToast("Ownership verified! Safe Handoff Panel unlocked.");
    } else if (decision === "more_info") {
      match.verificationStatus = "Under review";
      match.reviewerNotes = note || "Reviewer requested clearer details on concealed markings.";
      showToast("Status kept Under review with reviewer note.");
    } else if (decision === "reject") {
      match.verificationStatus = "Not a match";
      match.reviewerNotes = note || "Marked as Not a match after human comparison.";
      if (lostR && lostR.status !== "Returned") lostR.status = "Open";
      if (foundR && foundR.status !== "Returned") foundR.status = "Open";
      const verStep = match.timeline.find((t) => t.role === "Verification agent");
      if (verStep) {
        verStep.status = "Completed";
        verStep.summary = "Reviewer marked pair as Not a match; reports reopened for other candidates.";
        verStep.timestamp = `Today, ${nowLabel}`;
      }
      const coordStep = match.timeline.find((t) => t.role === "Coordination agent");
      if (coordStep) {
        coordStep.status = "Skipped";
        coordStep.summary = "Case closed as Not a match. No handoff scheduled.";
        coordStep.timestamp = `Today, ${nowLabel}`;
      }
      state.notifications.unshift({
        id: `NTF-${Date.now()}`,
        category: "Verification Requests",
        title: `Closed as Not a match: ${match.id}`,
        body: "Both reports remain open for future candidate matching.",
        matchId: match.id,
        time: "Just now",
        unread: true
      });
      showToast("Marked as Not a match");
    }

    notify();
    if (state.supabaseConfigured) {
      const updated = state.matches.find((m) => m.id === matchId);
      if (updated) {
        updateMatchDecisionSupabase(matchId, updated.verificationStatus, updated.reviewerNotes).catch(() => {});
      }
    }
  }

  function confirmPickupPlan(matchId, locationId, windowSlot) {
    const match = state.matches.find((m) => m.id === matchId);
    if (!match) return;
    const loc = PICKUP_LOCATIONS.find((l) => l.id === locationId) || PICKUP_LOCATIONS[0];
    const nowLabel = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

    match.handoff = {
      locationId: loc.id,
      locationName: loc.name,
      window: windowSlot,
      confirmed: true
    };

    const coordStep = match.timeline.find((t) => t.role === "Coordination agent");
    if (coordStep) {
      coordStep.status = "Active";
      coordStep.summary = `Pickup scheduled at ${loc.name} (${windowSlot}). Ready for in-person handoff confirmation.`;
      coordStep.timestamp = `Today, ${nowLabel}`;
    }

    state.notifications.unshift({
      id: `NTF-${Date.now()}`,
      category: "Pickup Updates",
      title: `Pickup confirmed: ${loc.name}`,
      body: `Scheduled window: ${windowSlot}. Bring student/staff ID for counter verification.`,
      matchId: match.id,
      time: "Just now",
      unread: true
    });

    notify();
    if (state.supabaseConfigured) {
      upsertHandoffSupabase(matchId, { ...match.handoff, returned: false }).catch(() => {});
    }
    showToast("Pickup location & time window confirmed!");
  }

  function markMatchReturned(matchId) {
    const match = state.matches.find((m) => m.id === matchId);
    if (!match) return;
    const nowLabel = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

    match.returned = true;
    match.returnedAt = `Today, ${nowLabel}`;
    match.verificationStatus = "Verified";

    const lostR = state.reports.find((r) => r.id === match.lostReportId);
    const foundR = state.reports.find((r) => r.id === match.foundReportId);
    if (lostR) lostR.status = "Returned";
    if (foundR) foundR.status = "Returned";

    const coordStep = match.timeline.find((t) => t.role === "Coordination agent");
    if (coordStep) {
      coordStep.status = "Completed";
      coordStep.summary = `Item handed off safely at ${match.handoff?.locationName || "Campus Lost & Found Desk"} and marked Returned.`;
      coordStep.timestamp = `Today, ${nowLabel}`;
    }

    // Close any other competing matches that referenced the now-returned items
    for (const other of state.matches) {
      if (
        other.id !== match.id &&
        !other.returned &&
        other.verificationStatus !== "Not a match" &&
        (other.lostReportId === match.lostReportId || other.foundReportId === match.foundReportId)
      ) {
        other.verificationStatus = "Not a match";
        other.reviewerNotes = `Closed automatically after item was returned under case ${match.id}.`;
      }
    }

    state.notifications.unshift({
      id: `NTF-${Date.now()}`,
      category: "Pickup Updates",
      title: `Item Returned: ${lostR?.title || match.id}`,
      body: "Case completed and archived in Report History & Returned Items.",
      matchId: match.id,
      time: "Just now",
      unread: true
    });

    notify();
    if (state.supabaseConfigured) {
      upsertHandoffSupabase(matchId, { ...(match.handoff || { locationName: "Campus Desk", window: "Confirmed" }), returned: true }).catch(() => {});
    }
    showToast("Marked as Returned! Great recovery.");
  }

  function markNotificationRead(notifId) {
    const n = state.notifications.find((item) => item.id === notifId);
    if (n) n.unread = false;
    notify();
  }

  function markAllNotificationsRead() {
    state.notifications.forEach((n) => {
      n.unread = false;
    });
    notify();
  }

  function resetDemoData() {
    const fresh = createInitialData();
    state.reports = fresh.reports;
    state.matches = fresh.matches;
    state.notifications = fresh.notifications;
    state.selectedMatchId = fresh.matches[0].id;
    state.reportSubmissionResult = null;
    state.selectedCampus = "all";
    clearFilters();
    notify();
    showToast("Demo data reset to initial campus sample");
  }

  async function initSupabase() {
    const callbackError = consumeOAuthCallbackError();
    if (callbackError) {
      state.authError = `Google sign-in error: ${callbackError}`;
    }

    state.supabaseConfigured = await isSupabaseConfigured();
    if (state.supabaseConfigured) {
      // Never retain a demo user when real Supabase credentials are configured
      if (state.user && !state.user.isSupabase) {
        state.user = null;
      }

      state.providerStatus = await getAuthProviderStatus();
      const profile = await getActiveSessionProfile();
      if (profile) {
        state.user = profile;
        state.reviewerMode = Boolean(profile.isStaff);
      }
      const supabase = await getSupabaseClient();
      if (supabase) {
        supabase.auth.onAuthStateChange(async (event, session) => {
          if (event === "SIGNED_OUT" || !session?.user) {
            state.user = null;
            notify();
            return;
          }
          const p = await getActiveSessionProfile();
          if (p) {
            state.user = p;
            state.reviewerMode = Boolean(p.isStaff);
            notify();
          }
        });
      }
    }
    notify();
  }

  initSupabase();

  return {
    state,
    subscribe,
    notify,
    showToast,
    toggleTheme,
    setCampus,
    setView,
    updateFilter,
    clearFilters,
    loginWithEmail,
    signUpWithEmail,
    loginDemoGoogle,
    sendDemoOtp,
    verifyDemoOtp,
    signOut,
    toggleReviewerMode,
    detectCurrentLocation,
    setDemoLocation,
    runLiveScan,
    submitReport,
    submitVerificationAnswers,
    reviewMatchDecision,
    confirmPickupPlan,
    markMatchReturned,
    markNotificationRead,
    markAllNotificationsRead,
    resetDemoData
  };
}
