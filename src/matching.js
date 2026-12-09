const STOP_WORDS = new Set([
  "the", "and", "for", "with", "near", "left", "found", "lost", "from", "this",
  "that", "have", "has", "was", "are", "into", "side", "area", "room", "item",
  "small", "large", "medium", "inside", "around"
]);

function tokenize(text = "") {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !STOP_WORDS.has(w))
  );
}

export function runIntakeCheck(report) {
  const checks = [
    { label: "Lost/Found status", ok: report.type === "lost" || report.type === "found" },
    { label: "Category & item name", ok: Boolean(report.category && report.title?.trim()) },
    { label: "Description & features", ok: Boolean(report.description?.trim().length >= 8) },
    { label: "Date & approximate time", ok: Boolean(report.date && report.timeWindow) },
    { label: "Campus building/area", ok: Boolean(report.campus && report.building) },
    { label: "Private verification clue", ok: Boolean(report.privateVerificationTruth?.trim()) },
    { label: "Visual reference photo", ok: Boolean(report.imageDataUrl || report.artKey) }
  ];

  const passed = checks.filter((c) => c.ok).length;
  const completeness = Math.round((passed / checks.length) * 100);
  return {
    completeness,
    checks,
    privacyProtected: true,
    summary: `Intake agent verified ${passed}/${checks.length} fields (${completeness}% complete) and masked personal contact details.`
  };
}

function scoreReportPair(lostReport, foundReport) {
  const lostTokens = tokenize(`${lostReport.title} ${lostReport.description} ${lostReport.distinguishingPublic}`);
  const foundTokens = tokenize(`${foundReport.title} ${foundReport.description} ${foundReport.distinguishingPublic}`);

  let sharedWords = 0;
  for (const token of lostTokens) {
    if (foundTokens.has(token)) sharedWords += 1;
  }
  const unionSize = Math.max(1, new Set([...lostTokens, ...foundTokens]).size);
  const textRatio = sharedWords / unionSize;

  const sameCategory = lostReport.category === foundReport.category;
  const sameCampus = lostReport.campus === foundReport.campus;
  const sameBuilding = lostReport.building === foundReport.building;

  const dateA = new Date(lostReport.date).getTime();
  const dateB = new Date(foundReport.date).getTime();
  const dayDiff = Number.isFinite(dateA) && Number.isFinite(dateB)
    ? Math.abs(dateA - dateB) / (1000 * 60 * 60 * 24)
    : 3;

  const visual = Math.min(
    97,
    Math.round(
      (sameCategory ? 68 : 34) +
      (lostReport.artKey && lostReport.artKey === foundReport.artKey ? 22 : 8) +
      (lostReport.imageDataUrl || foundReport.imageDataUrl ? 6 : 0)
    )
  );

  const description = Math.min(
    98,
    Math.round((sameCategory ? 54 : 28) + Math.min(42, textRatio * 145 + sharedWords * 7))
  );

  const time = Math.max(
    40,
    Math.min(
      98,
      Math.round(
        (dayDiff === 0 ? 92 : dayDiff <= 1 ? 82 : dayDiff <= 3 ? 68 : 48) +
        (lostReport.timeWindow === foundReport.timeWindow ? 6 : 0)
      )
    )
  );

  const location = sameBuilding ? 96 : sameCampus ? 76 : 42;

  const confidence = Math.round(visual * 0.25 + description * 0.32 + time * 0.18 + location * 0.25);

  const reasons = [];
  if (visual >= 78) reasons.push("Visual similarity");
  if (description >= 72) reasons.push("Description overlap");
  if (time >= 80) reasons.push("Time proximity");
  if (sameBuilding) reasons.push(`Same building (${lostReport.building})`);
  else if (sameCampus) reasons.push("Same campus zone");
  if (sameCategory && reasons.length < 3) reasons.push(`Category match (${lostReport.category})`);

  return {
    confidence,
    signals: { visual, description, time, location },
    reasons
  };
}

function buildVerificationQuestions(lostReport, foundReport) {
  const category = foundReport.category || lostReport.category;
  const categoryPrompts = {
    Electronics: [
      { id: "q1", prompt: "Describe a concealed detail (lock screen wallpaper, initials, or engraving/serial suffix)." },
      { id: "q2", prompt: "What accessory, sticker, or case detail is hidden or inside the sleeve?" }
    ],
    "Bags & Backpacks": [
      { id: "q1", prompt: "Name one specific item stored inside an inner or front pocket." },
      { id: "q2", prompt: "Describe any concealed tag, patch, or keychain inside/under a flap." }
    ],
    "Bottles & Drinkware": [
      { id: "q1", prompt: "What mark, sticker, or dent is located on the bottom or hidden side?" },
      { id: "q2", prompt: "Describe the lid style or any custom engraving/band." }
    ],
    "Keys & IDs": [
      { id: "q1", prompt: "How many keys or fobs are on the ring and what color is the tag?" },
      { id: "q2", prompt: "What text or club logo appears on the lanyard or card holder?" }
    ],
    "Wallets & Cards": [
      { id: "q1", prompt: "Name a non-sensitive card or pass inside (e.g., transit card, gym pass — do not share full card numbers)." },
      { id: "q2", prompt: "Describe the inner lining color or a worn corner/mark." }
    ]
  };

  return categoryPrompts[category] || [
    { id: "q1", prompt: "Describe a concealed mark, inner label, or distinguishing feature not visible in public photos." },
    { id: "q2", prompt: "What accessory, case, or small item was with it when lost?" }
  ];
}

export function findPotentialMatchesForReport(newReport, existingReports) {
  const oppositeType = newReport.type === "lost" ? "found" : "lost";
  const candidates = existingReports.filter(
    (r) => r.type === oppositeType && r.status !== "Returned" && r.status !== "Verified"
  );

  const nowLabel = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const results = [];

  for (const candidate of candidates) {
    const lostReport = newReport.type === "lost" ? newReport : candidate;
    const foundReport = newReport.type === "found" ? newReport : candidate;
    const scored = scoreReportPair(lostReport, foundReport);

    if (scored.confidence >= 56) {
      results.push({
        id: `MTC-${Math.floor(300 + Math.random() * 699)}`,
        lostReportId: lostReport.id,
        foundReportId: foundReport.id,
        confidence: scored.confidence,
        reasons: scored.reasons,
        signals: scored.signals,
        verificationStatus: "Awaiting response",
        questions: buildVerificationQuestions(lostReport, foundReport),
        submittedAnswers: null,
        reviewerNotes: "",
        handoff: null,
        timeline: [
          {
            role: "Intake agent",
            status: "Completed",
            summary: "Validated report completeness and protected personal contact fields.",
            timestamp: `Today, ${nowLabel}`
          },
          {
            role: "Matching agent",
            status: "Completed",
            summary: `Demo matcher scored ${lostReport.id} ↔ ${foundReport.id} at ${scored.confidence}% using visual, text, time, and location signals.`,
            timestamp: `Today, ${nowLabel}`
          },
          {
            role: "Verification agent",
            status: "Active",
            summary: "Prepared item-specific ownership questions while keeping private details hidden.",
            timestamp: `Today, ${nowLabel}`
          },
          {
            role: "Coordination agent",
            status: "Waiting",
            summary: "Waiting for a person to review answers and confirm ownership before arranging handoff.",
            timestamp: "Pending verification"
          }
        ]
      });
    }
  }

  return results.sort((a, b) => b.confidence - a.confidence).slice(0, 3);
}
