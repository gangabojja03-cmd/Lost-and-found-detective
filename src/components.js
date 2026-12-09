import {
  BUILDINGS,
  CAMPUSES,
  CATEGORIES,
  getDistanceMeters,
  getItemSvg,
  ITEM_PHOTO_URLS,
  PICKUP_LOCATIONS,
  PICKUP_WINDOWS,
  SAMPLE_PHOTO_OPTIONS
} from "./data.js";

export function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderItemMedia(report) {
  if (report.imageDataUrl) {
    return `<img src="${escapeHtml(report.imageDataUrl)}" alt="${escapeHtml(report.title)}" />`;
  }
  const photoUrl = ITEM_PHOTO_URLS[report.artKey];
  if (photoUrl) {
    return `<img src="${escapeHtml(photoUrl)}" alt="${escapeHtml(report.title)}" loading="lazy" />`;
  }
  return getItemSvg(report.artKey || "backpack");
}

function getStatusBadgeClass(status) {
  switch (status) {
    case "Awaiting response":
    case "Open":
      return "badge-awaiting";
    case "Under review":
    case "Under Review":
      return "badge-review";
    case "Verified":
      return "badge-verified";
    case "Not a match":
      return "badge-rejected";
    case "Returned":
      return "badge-returned";
    default:
      return "badge-awaiting";
  }
}

function getCampusName(campusId) {
  return CAMPUSES.find((c) => c.id === campusId)?.name || "University Campus";
}

function renderThemeButton(theme) {
  const isDark = theme === "dark";
  return `
    <button type="button" class="theme-pill-btn" data-action="toggle-theme" aria-label="Switch color theme">
      <span>${isDark ? "☀️" : "🌙"}</span>
      <span>${isDark ? "Sky Blue Theme" : "Dark Theme"}</span>
    </button>
  `;
}

export function renderLoginView(state) {
  const isGoogle = state.authTab === "google";

  return `
    <div class="login-page">
      <header class="login-topbar">
        <div class="brand-lockup">
          <div class="brand-icon" aria-hidden="true">🔎</div>
          <div>
            <p class="brand-title">Lost &amp; Found Detective</p>
            <p class="brand-subtitle">University Campus Recovery &amp; Verification</p>
          </div>
        </div>
        ${renderThemeButton(state.theme)}
      </header>

      <main class="login-container">
        <section class="login-hero-panel" aria-label="Campus recovery overview">
          <div>
            <span class="badge badge-demo">Campus Prototype · Demo Authentication</span>
          </div>
          <h1>Recover lost campus belongings safely and accurately.</h1>
          <p>
            Report lost or found items across campus buildings, inspect AI-assisted demo match signals,
            verify ownership privately, and coordinate safe public desk pickups.
          </p>
          <ul class="hero-feature-list">
            <li>
              <span aria-hidden="true">🛡️</span>
              <span>Privacy-first verification keeps concealed marks and personal contact info hidden.</span>
            </li>
            <li>
              <span aria-hidden="true">🤖</span>
              <span>Coordinated Intake, Matching, Verification &amp; Coordination agent timeline (Demo).</span>
            </li>
            <li>
              <span aria-hidden="true">🏫</span>
              <span>Trusted public handoff desks across Library, Student Union, and Campus Safety.</span>
            </li>
          </ul>
        </section>

        <section class="login-card" aria-label="Sign in to Lost & Found Detective">
          <div class="login-card-header">
            <h2>Sign in to Campus Portal</h2>
            <p>Choose Gmail or phone verification to access your campus dashboard.</p>
          </div>

          <div class="callout ${state.supabaseConfigured ? "callout-success" : "callout-info"}" role="note">
            <span aria-hidden="true">${state.supabaseConfigured ? "🔐" : "ℹ️"}</span>
            <div>
              ${state.supabaseConfigured
                ? `<strong>Supabase Live Auth Connected:</strong> Sign in with Google OAuth or SMS Phone OTP via your configured Supabase project.`
                : `<strong>Demo Sign-In Notice:</strong> Supabase project credentials are not configured yet in <code>src/config.js</code>. Sign-in runs interactively in browser demo mode and does not establish real external authentication.`}
            </div>
          </div>

          <div class="auth-tabs" role="tablist" aria-label="Sign-in method">
            <button
              type="button"
              role="tab"
              aria-selected="${isGoogle}"
              class="auth-tab ${isGoogle ? "active" : ""}"
              data-action="switch-auth-tab"
              data-tab="google"
            >
              <span>G</span>
              <span>Continue with Google</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected="${!isGoogle}"
              class="auth-tab ${!isGoogle ? "active" : ""}"
              data-action="switch-auth-tab"
              data-tab="phone"
            >
              <span>📱</span>
              <span>Continue with phone</span>
            </button>
          </div>

          ${state.authError ? `<div class="callout callout-danger" role="alert"><strong>Error:</strong> ${escapeHtml(state.authError)}</div>` : ""}
          ${state.authSuccess ? `<div class="callout callout-success" role="status"><strong>Success:</strong> ${escapeHtml(state.authSuccess)}</div>` : ""}

          ${state.supabaseConfigured && state.providerStatus?.checked ? `
            <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
              <span class="badge ${state.providerStatus.googleEnabled ? "badge-verified" : "badge-review"}">
                Google OAuth: ${state.providerStatus.googleEnabled ? "Enabled" : "Needs Dashboard Setup"}
              </span>
              <span class="badge ${state.providerStatus.phoneEnabled ? "badge-verified" : "badge-review"}">
                Phone SMS OTP: ${state.providerStatus.phoneEnabled ? "Enabled" : "Needs Dashboard Setup"}
              </span>
            </div>
          ` : ""}

          ${isGoogle ? `
            <form id="google-login-form" class="form-group" style="gap: 1rem;">
              ${state.supabaseConfigured ? `
                <p style="margin:0; font-size:0.88rem; font-weight:600; color:var(--text-secondary);">
                  Sign in with your Google account via Supabase OAuth.
                  ${state.providerStatus?.checked && !state.providerStatus.googleEnabled
                    ? " (Enable the Google provider in your Supabase Dashboard first.)"
                    : ""}
                </p>
              ` : `
                <div class="form-group">
                  <label class="form-label" for="google-email-input">
                    <span>University Gmail / Google Account</span>
                    <span class="label-hint">Demo input</span>
                  </label>
                  <input
                    id="google-email-input"
                    name="googleEmail"
                    type="email"
                    class="form-control"
                    value="${escapeHtml(state.googleEmail)}"
                    placeholder="name@campus.edu or name@gmail.com"
                    required
                  />
                </div>
                <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
                  <button type="button" class="btn btn-ghost btn-sm" data-action="fill-demo-email" data-email="alex.rivera@campus.edu">
                    Use alex.rivera@campus.edu
                  </button>
                  <button type="button" class="btn btn-ghost btn-sm" data-action="fill-demo-email" data-email="error@gmail.com">
                    Test Error State
                  </button>
                </div>
              `}
              <button type="submit" class="btn btn-primary btn-lg" ${state.authLoading ? "disabled" : ""}>
                ${state.authLoading
                  ? "Connecting..."
                  : state.supabaseConfigured
                    ? "Continue with Google"
                    : "Continue with Google (Demo)"}
              </button>
            </form>
          ` : `
            <div class="form-group" style="gap: 1rem;">
              <form id="phone-send-form" class="form-group" style="gap: 0.9rem;">
                <div class="form-group">
                  <label class="form-label" for="phone-number-input">
                    <span>Phone Number</span>
                    <span class="label-hint">Country code + number</span>
                  </label>
                  <div class="phone-input-group">
                    <select id="phone-country-select" name="phoneCountry" class="form-control" aria-label="Country code">
                      <option value="+1" ${state.phoneCountry === "+1" ? "selected" : ""}>🇺🇸 +1</option>
                      <option value="+44" ${state.phoneCountry === "+44" ? "selected" : ""}>🇬🇧 +44</option>
                      <option value="+91" ${state.phoneCountry === "+91" ? "selected" : ""}>🇮🇳 +91</option>
                      <option value="+61" ${state.phoneCountry === "+61" ? "selected" : ""}>🇦🇺 +61</option>
                      <option value="+49" ${state.phoneCountry === "+49" ? "selected" : ""}>🇩🇪 +49</option>
                    </select>
                    <input
                      id="phone-number-input"
                      name="phoneNumber"
                      type="tel"
                      class="form-control"
                      value="${escapeHtml(state.phoneNumber)}"
                      placeholder="555 234 8910"
                      required
                    />
                  </div>
                </div>
                ${state.supabaseConfigured ? `
                  ${state.providerStatus?.checked && !state.providerStatus.phoneEnabled ? `
                    <p style="margin:0; font-size:0.84rem; font-weight:600; color:var(--text-muted);">
                      Phone SMS logins are currently disabled in Supabase Dashboard (provider: ${escapeHtml(state.providerStatus.smsProvider || "none")}).
                    </p>
                  ` : ""}
                ` : `
                  <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
                    <button type="button" class="btn btn-ghost btn-sm" data-action="fill-demo-phone">
                      Fill Demo Number (555-234-8910)
                    </button>
                  </div>
                `}
                <button type="submit" class="btn btn-secondary btn-lg" ${state.authLoading ? "disabled" : ""}>
                  ${state.authLoading && !state.otpSent
                    ? "Sending Code..."
                    : state.otpSent
                      ? (state.supabaseConfigured ? "Resend Verification Code" : "Resend Demo Code")
                      : (state.supabaseConfigured ? "Send Verification Code" : "Send Verification Code (Demo)")}
                </button>
              </form>

              ${state.otpSent ? `
                <form id="phone-verify-form" class="form-group" style="gap: 0.85rem; padding-top: 0.75rem; border-top: 2px solid var(--border-subtle);">
                  <div class="form-group">
                    <label class="form-label" for="otp-code-input">
                      <span>One-Time Verification Code</span>
                      <span class="label-hint">${state.supabaseConfigured ? "Enter 6-digit SMS code" : `Demo OTP: ${state.demoOtpCode}`}</span>
                    </label>
                    <input
                      id="otp-code-input"
                      name="otpCode"
                      type="text"
                      inputmode="numeric"
                      maxlength="6"
                      class="form-control"
                      value="${escapeHtml(state.otpInput)}"
                      placeholder="${state.supabaseConfigured ? "Enter 6-digit SMS code" : "Enter 6-digit code (482910)"}"
                      required
                    />
                  </div>
                  <button type="submit" class="btn btn-primary btn-lg" ${state.authLoading ? "disabled" : ""}>
                    ${state.authLoading
                      ? "Verifying Code..."
                      : (state.supabaseConfigured ? "Verify & Sign In" : "Verify & Sign In (Demo)")}
                  </button>
                </form>
              ` : ""}
            </div>
          `}
        </section>
      </main>
    </div>
  `;
}

export function renderTopbar(state) {
  const unreadCount = state.notifications.filter((n) => n.unread).length;
  const initials = (state.user?.name || "CU")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return `
    <header class="topbar">
      <div class="topbar-inner">
        <div class="brand-lockup">
          <div class="brand-icon" aria-hidden="true">🔎</div>
          <div>
            <p class="brand-title">Lost &amp; Found Detective</p>
            <p class="brand-subtitle">Campus Recovery Portal · ${state.supabaseConfigured ? "Supabase Connected" : "Demo Mode"}</p>
          </div>
        </div>

        <nav class="topbar-nav" aria-label="Main navigation">
          <button type="button" class="nav-pill ${state.activeView === "dashboard" ? "active" : ""}" data-action="nav" data-view="dashboard">
            Dashboard
          </button>
          <button type="button" class="nav-pill ${state.activeView === "report" ? "active" : ""}" data-action="nav" data-view="report">
            Report Item
          </button>
          <button type="button" class="nav-pill ${state.activeView === "matches" ? "active" : ""}" data-action="nav" data-view="matches">
            Matches &amp; Verify
          </button>
          <button type="button" class="nav-pill ${state.activeView === "history" ? "active" : ""}" data-action="nav" data-view="history">
            History &amp; Returned
          </button>
        </nav>

        <div class="topbar-controls">
          <div class="campus-select-wrap">
            <span aria-hidden="true">🏫</span>
            <label for="campus-selector" class="sr-only">Select Campus</label>
            <select id="campus-selector" class="campus-select" data-action="change-campus">
              ${CAMPUSES.map((c) => `
                <option value="${c.id}" ${state.selectedCampus === c.id ? "selected" : ""}>
                  ${escapeHtml(c.name)}
                </option>
              `).join("")}
            </select>
          </div>

          <button
            type="button"
            class="location-pill-bar"
            data-action="detect-location"
            title="${escapeHtml(state.currentLocation.note)}"
          >
            <span class="live-dot" aria-hidden="true"></span>
            <span>
              ${state.currentLocation.status === "locating"
                ? "Locating GPS..."
                : `📍 ${escapeHtml(state.currentLocation.nearestBuilding)}`}
            </span>
          </button>

          ${renderThemeButton(state.theme)}

          <div class="profile-menu-wrap">
            <button
              type="button"
              class="icon-btn"
              data-action="toggle-notifications"
              aria-expanded="${state.showNotifications}"
              aria-label="Open notifications (${unreadCount} unread)"
            >
              <span aria-hidden="true">🔔</span>
              ${unreadCount > 0 ? `<span class="notif-count-badge">${unreadCount}</span>` : ""}
            </button>

            ${state.showNotifications ? renderNotificationDropdown(state) : ""}
          </div>

          <div class="profile-menu-wrap">
            <button
              type="button"
              class="profile-trigger"
              data-action="toggle-profile-menu"
              aria-expanded="${state.showProfileMenu}"
            >
              <span class="avatar-circle">${escapeHtml(initials)}</span>
              <span>${escapeHtml(state.user?.name || "User")}</span>
              <span aria-hidden="true">▾</span>
            </button>

            ${state.showProfileMenu ? renderProfileDropdown(state) : ""}
          </div>
        </div>
      </div>
    </header>
  `;
}

function renderNotificationDropdown(state) {
  return `
    <div class="dropdown-panel notif-dropdown" role="dialog" aria-label="Notification Center">
      <div class="dropdown-header">
        <h3>Notifications</h3>
        <button type="button" class="btn btn-ghost btn-sm" data-action="mark-all-read">Mark all read</button>
      </div>
      ${state.notifications.length === 0 ? `
        <p style="margin:0.5rem 0; color:var(--text-muted); font-weight:600;">No notifications yet.</p>
      ` : state.notifications.map((n) => `
        <div
          class="notif-item ${n.unread ? "unread" : ""}"
          data-action="open-notification"
          data-notif-id="${escapeHtml(n.id)}"
          data-match-id="${escapeHtml(n.matchId || "")}"
          tabindex="0"
          role="button"
        >
          <div style="display:flex; justify-content:space-between; gap:0.5rem; align-items:center;">
            <span class="chip">${escapeHtml(n.category)}</span>
            <span style="font-size:0.74rem; font-weight:700; color:var(--text-muted);">${escapeHtml(n.time)}</span>
          </div>
          <div style="font-weight:800; font-size:0.88rem;">${escapeHtml(n.title)}</div>
          <div style="font-size:0.81rem; font-weight:600; color:var(--text-secondary);">${escapeHtml(n.body)}</div>
        </div>
      `).join("")}
    </div>
  `;
}

function renderProfileDropdown(state) {
  return `
    <div class="dropdown-panel" role="menu" aria-label="Account Menu">
      <div style="display:flex; flex-direction:column; gap:0.2rem;">
        <strong style="font-size:0.96rem;">${escapeHtml(state.user?.name || "")}</strong>
        <span style="font-size:0.8rem; font-weight:600; color:var(--text-muted);">${escapeHtml(state.user?.identifier || "")}</span>
        <div style="margin-top:0.25rem; display:flex; gap:0.35rem; flex-wrap:wrap;">
          <span class="chip">${escapeHtml(state.user?.provider || "Demo")}</span>
          <span class="chip">${state.reviewerMode ? "Staff/Finder Reviewer" : "Student View"}</span>
        </div>
      </div>

      <div class="dropdown-divider"></div>

      <button type="button" class="menu-item-btn" data-action="toggle-reviewer-mode">
        <span>🛡️ Private Reviewer Mode</span>
        <span class="badge ${state.reviewerMode ? "badge-verified" : "badge-rejected"}">${state.reviewerMode ? "ON" : "OFF"}</span>
      </button>

      <button type="button" class="menu-item-btn" data-action="toggle-theme">
        <span>${state.theme === "dark" ? "☀️ Switch to Sky Blue" : "🌙 Switch to Dark Theme"}</span>
      </button>

      <button type="button" class="menu-item-btn" data-action="reset-demo">
        <span>↺ Reset Demo Sample Data</span>
      </button>

      <div class="dropdown-divider"></div>

      <button type="button" class="menu-item-btn" style="color:var(--danger-text);" data-action="sign-out">
        <span>🚪 Sign Out</span>
      </button>
    </div>
  `;
}

function getScopedReports(state) {
  if (state.selectedCampus === "all") return state.reports;
  return state.reports.filter((r) => r.campus === state.selectedCampus);
}

function getReportMatchInfo(state, reportId) {
  const related = state.matches.filter(
    (m) => (m.lostReportId === reportId || m.foundReportId === reportId) && m.verificationStatus !== "Not a match"
  );
  if (related.length === 0) return { count: 0, topConfidence: 0, topMatch: null };
  const sorted = [...related].sort((a, b) => b.confidence - a.confidence);
  return {
    count: sorted.length,
    topConfidence: sorted[0].confidence,
    topMatch: sorted[0]
  };
}

function passesFilters(state, report) {
  const f = state.filters;
  if (f.category !== "all" && report.category !== f.category) return false;
  if (f.location !== "all" && report.building !== f.location) return false;
  if (f.status !== "all" && report.status.toLowerCase() !== f.status.toLowerCase()) return false;

  if (f.dateRange !== "all") {
    const refNow = new Date("2026-12-09T12:00:00").getTime();
    const rTime = new Date(report.date).getTime();
    const diffDays = (refNow - rTime) / (1000 * 60 * 60 * 24);
    if (f.dateRange === "today" && diffDays > 1.2) return false;
    if (f.dateRange === "7d" && diffDays > 7) return false;
    if (f.dateRange === "30d" && diffDays > 30) return false;
  }

  if (f.matchStrength !== "all") {
    const info = getReportMatchInfo(state, report.id);
    if (f.matchStrength === "high" && info.topConfidence < 80) return false;
    if (f.matchStrength === "medium" && (info.topConfidence < 60 || info.topConfidence >= 80)) return false;
    if (f.matchStrength === "unmatched" && info.count > 0) return false;
  }

  if (f.search.trim()) {
    const q = f.search.trim().toLowerCase();
    const haystack = `${report.title} ${report.description} ${report.building} ${report.category} ${report.id}`.toLowerCase();
    if (!haystack.includes(q)) return false;
  }

  return true;
}

function renderLocationRadarPanel(state, scopedReports) {
  const loc = state.currentLocation;
  const activeBuilding = BUILDINGS.find((b) => b.id === loc.nearestBuilding) || BUILDINGS[0];
  const openItems = scopedReports.filter((r) => r.status !== "Returned").slice(0, 6);

  return `
    <section class="section-card ${state.isScanning ? "scanning-active" : ""}" aria-label="Current Location and Live Campus Radar">
      <div class="section-header">
        <div>
          <h2 class="section-title">
            <span>📍 Current Location &amp; Live Campus Radar</span>
            <span class="badge ${loc.source === "gps" ? "badge-verified" : "badge-demo-surface"}">
              ${loc.source === "gps" ? "Live Browser GPS" : "Demo Campus GPS"}
            </span>
          </h2>
          <p class="section-subtitle">${escapeHtml(loc.note)}</p>
        </div>
        <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
          <button type="button" class="btn btn-primary btn-sm" data-action="detect-location">
            ${loc.status === "locating" ? "⏳ Detecting GPS..." : "📡 Detect Live GPS"}
          </button>
          <button type="button" class="btn btn-ghost btn-sm" data-action="filter-nearest">
            🎯 Filter Near Me (${escapeHtml(loc.nearestBuilding)})
          </button>
        </div>
      </div>

      <div class="location-radar-grid">
        <div class="radar-map-box" role="img" aria-label="Live campus radar centered near ${escapeHtml(activeBuilding.id)}">
          <div class="radar-grid-lines"></div>
          <div class="radar-ring radar-ring-1"></div>
          <div class="radar-ring radar-ring-2"></div>
          <div class="radar-ring radar-ring-3"></div>
          <div class="radar-sweep"></div>

          <div class="radar-legend">
            <span>🛰️ Campus Zone: ${escapeHtml(activeBuilding.label)}</span>
            <span>Updated: ${escapeHtml(loc.updatedAt)}</span>
          </div>

          <div
            class="radar-pin radar-pin-user"
            style="left:${activeBuilding.x}%; top:${activeBuilding.y}%;"
            title="Your current location"
          >
            <span>📍 You</span>
          </div>

          ${openItems.map((item, idx) => {
            const b = BUILDINGS.find((bld) => bld.id === item.building) || BUILDINGS[0];
            const offsetX = ((idx % 3) - 1) * 5;
            const offsetY = (idx % 2 === 0 ? -6 : 6);
            return `
              <div
                class="radar-pin ${item.type === "lost" ? "radar-pin-lost" : "radar-pin-found"}"
                style="left:${Math.min(88, Math.max(12, b.x + offsetX))}%; top:${Math.min(84, Math.max(18, b.y + offsetY))}%;"
                title="${escapeHtml(item.title)} at ${escapeHtml(item.building)}"
              >
                <span>${item.type === "lost" ? "❗" : "📦"} ${escapeHtml(item.building.split(" ")[0])}</span>
              </div>
            `;
          }).join("")}

          <div class="radar-legend">
            <span>🟢 Your Location · 🔴 Lost · 🔵 Found</span>
            <span>Coords: ${loc.lat}, ${loc.lng} (±${loc.accuracyMeters}m)</span>
          </div>
        </div>

        <div style="display:flex; flex-direction:column; gap:0.75rem; justify-content:space-between;">
          <div style="background:var(--bg-surface-alt); border:1.5px solid var(--border-color); border-radius:14px; padding:0.9rem; display:flex; flex-direction:column; gap:0.4rem;">
            <span style="font-size:0.76rem; font-weight:800; text-transform:uppercase; color:var(--text-muted);">Detected Position</span>
            <strong style="font-size:1.05rem;">${escapeHtml(activeBuilding.label)}</strong>
            <span style="font-size:0.84rem; font-weight:700; color:var(--text-secondary);">
              📏 ~${loc.distanceMeters}m from building center · ${escapeHtml(getCampusName(loc.nearestCampus))}
            </span>
            <span style="font-size:0.8rem; font-weight:600; color:var(--text-muted);">
              Lat ${loc.lat}, Lng ${loc.lng}
            </span>
          </div>

          <div style="display:flex; flex-direction:column; gap:0.45rem;">
            <span style="font-size:0.78rem; font-weight:800; color:var(--text-secondary);">Simulate Walking Across Campus (Demo):</span>
            <div style="display:flex; gap:0.45rem; flex-wrap:wrap;">
              ${["Main Library", "Student Union", "Science & Engineering Hall", "Athletic & Rec Center"].map((bId) => `
                <button
                  type="button"
                  class="btn btn-sm ${loc.nearestBuilding === bId ? "btn-primary" : "btn-ghost"}"
                  data-action="sim-location"
                  data-building="${escapeHtml(bId)}"
                >
                  ${escapeHtml(bId)}
                </button>
              `).join("")}
            </div>
          </div>
        </div>
      </div>
    </section>
  `;
}

export function renderDashboardView(state) {
  const scopedReports = getScopedReports(state);
  const openLostCount = scopedReports.filter((r) => r.type === "lost" && r.status !== "Returned").length;
  const foundCount = scopedReports.filter((r) => r.type === "found" && r.status !== "Returned").length;
  const returnedCount = scopedReports.filter((r) => r.status === "Returned").length / 2 >= 1
    ? Math.round(scopedReports.filter((r) => r.status === "Returned").length / 2)
    : scopedReports.filter((r) => r.status === "Returned").length;

  const scopedReportIds = new Set(scopedReports.map((r) => r.id));
  const activeMatches = state.matches
    .filter((m) => {
      if (m.returned || m.verificationStatus === "Not a match") return false;
      const lr = state.reports.find((r) => r.id === m.lostReportId);
      const fr = state.reports.find((r) => r.id === m.foundReportId);
      return lr?.status !== "Returned" && fr?.status !== "Returned";
    })
    .filter((m) => state.selectedCampus === "all" || scopedReportIds.has(m.lostReportId) || scopedReportIds.has(m.foundReportId))
    .sort((a, b) => b.confidence - a.confidence);

  const filteredReports = scopedReports.filter((r) => passesFilters(state, r));

  const filteredMatches = activeMatches.filter((m) => {
    const lostR = state.reports.find((r) => r.id === m.lostReportId);
    const foundR = state.reports.find((r) => r.id === m.foundReportId);
    if (state.filters.category !== "all" && lostR?.category !== state.filters.category && foundR?.category !== state.filters.category) {
      return false;
    }
    if (state.filters.location !== "all" && lostR?.building !== state.filters.location && foundR?.building !== state.filters.location) {
      return false;
    }
    if (state.filters.matchStrength === "high" && m.confidence < 80) return false;
    if (state.filters.matchStrength === "medium" && (m.confidence < 60 || m.confidence >= 80)) return false;
    if (state.filters.matchStrength === "unmatched") return false;
    return true;
  });

  return `
    <section class="dashboard-hero">
      <div class="hero-copy">
        <div style="display:flex; gap:0.5rem; flex-wrap:wrap; align-items:center;">
          <span class="badge badge-demo">🏫 ${escapeHtml(getCampusName(state.selectedCampus))}</span>
          <span class="live-indicator"><span class="live-dot" aria-hidden="true"></span> LIVE REAL-TIME RADAR</span>
        </div>
        <h1>Report an item &amp; uncover possible matches</h1>
        <p>
          Submit a lost or found report in under a minute. Our demo detective agents check completeness,
          compare signals, and protect ownership details until a person verifies the return.
        </p>
      </div>
      <div class="hero-actions" role="group" aria-label="Report an item actions">
        <button type="button" class="btn btn-white btn-lg" data-action="start-report" data-report-type="lost">
          <span>❗</span>
          <span>I lost something</span>
        </button>
        <button type="button" class="btn btn-outline-white btn-lg" data-action="start-report" data-report-type="found">
          <span>✅</span>
          <span>I found something</span>
        </button>
      </div>
    </section>

    <div class="live-ticker-bar" aria-live="polite">
      <div class="live-ticker-content">
        <span class="live-dot live-dot-sky" aria-hidden="true"></span>
        <span>${escapeHtml(state.liveTickerMessages[state.liveTickerIndex % state.liveTickerMessages.length])}</span>
      </div>
      <button type="button" class="btn btn-primary btn-sm" data-action="run-live-scan" ${state.isScanning ? "disabled" : ""}>
        ${state.isScanning ? "📡 Scanning Campus..." : "📡 Run Live Scan"}
      </button>
    </div>

    ${renderLocationRadarPanel(state, scopedReports)}

    <section class="kpi-grid" aria-label="Campus recovery summary">
      <article class="kpi-card">
        <div class="kpi-top">
          <span class="kpi-label">Open Lost Reports</span>
          <span aria-hidden="true">🔍</span>
        </div>
        <div class="kpi-value">${openLostCount}</div>
        <div class="kpi-sub">Active student &amp; staff searches</div>
      </article>
      <article class="kpi-card">
        <div class="kpi-top">
          <span class="kpi-label">Found Items</span>
          <span aria-hidden="true">📦</span>
        </div>
        <div class="kpi-value">${foundCount}</div>
        <div class="kpi-sub">Logged at desks &amp; buildings</div>
      </article>
      <article class="kpi-card">
        <div class="kpi-top">
          <span class="kpi-label">Possible Matches</span>
          <span aria-hidden="true">✨</span>
        </div>
        <div class="kpi-value">${activeMatches.length}</div>
        <div class="kpi-sub">Ranked by demo matcher</div>
      </article>
      <article class="kpi-card">
        <div class="kpi-top">
          <span class="kpi-label">Items Returned</span>
          <span aria-hidden="true">🤝</span>
        </div>
        <div class="kpi-value">${returnedCount}</div>
        <div class="kpi-sub">Verified safe handoffs</div>
      </article>
    </section>

    <section class="section-card" aria-label="Filter campus reports and matches">
      <div class="section-header">
        <div>
          <h2 class="section-title">Filter Reports &amp; Matches</h2>
          <p class="section-subtitle">Narrow results by category, date, campus building, status, or demo match strength.</p>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" data-action="clear-filters">Clear Filters</button>
      </div>

      <div class="filters-bar">
        <div class="filter-field">
          <label for="filter-search">Keyword</label>
          <input id="filter-search" class="form-control" type="search" placeholder="Search item, ID, building..." value="${escapeHtml(state.filters.search)}" data-filter="search" />
        </div>
        <div class="filter-field">
          <label for="filter-category">Category</label>
          <select id="filter-category" class="form-control" data-filter="category">
            <option value="all">All Categories</option>
            ${CATEGORIES.map((c) => `<option value="${c}" ${state.filters.category === c ? "selected" : ""}>${c}</option>`).join("")}
          </select>
        </div>
        <div class="filter-field">
          <label for="filter-date">Date</label>
          <select id="filter-date" class="form-control" data-filter="dateRange">
            <option value="all" ${state.filters.dateRange === "all" ? "selected" : ""}>All Dates</option>
            <option value="today" ${state.filters.dateRange === "today" ? "selected" : ""}>Today</option>
            <option value="7d" ${state.filters.dateRange === "7d" ? "selected" : ""}>Last 7 Days</option>
            <option value="30d" ${state.filters.dateRange === "30d" ? "selected" : ""}>Last 30 Days</option>
          </select>
        </div>
        <div class="filter-field">
          <label for="filter-location">Location</label>
          <select id="filter-location" class="form-control" data-filter="location">
            <option value="all">All Buildings</option>
            ${BUILDINGS.map((b) => `<option value="${b.id}" ${state.filters.location === b.id ? "selected" : ""}>${b.id}</option>`).join("")}
          </select>
        </div>
        <div class="filter-field">
          <label for="filter-status">Status</label>
          <select id="filter-status" class="form-control" data-filter="status">
            <option value="all" ${state.filters.status === "all" ? "selected" : ""}>All Statuses</option>
            <option value="Open" ${state.filters.status === "Open" ? "selected" : ""}>Open</option>
            <option value="Under Review" ${state.filters.status === "Under Review" ? "selected" : ""}>Under Review</option>
            <option value="Verified" ${state.filters.status === "Verified" ? "selected" : ""}>Verified</option>
            <option value="Returned" ${state.filters.status === "Returned" ? "selected" : ""}>Returned</option>
          </select>
        </div>
        <div class="filter-field">
          <label for="filter-strength">Match Strength</label>
          <select id="filter-strength" class="form-control" data-filter="matchStrength">
            <option value="all" ${state.filters.matchStrength === "all" ? "selected" : ""}>All Strengths</option>
            <option value="high" ${state.filters.matchStrength === "high" ? "selected" : ""}>High (80%+)</option>
            <option value="medium" ${state.filters.matchStrength === "medium" ? "selected" : ""}>Medium (60–79%)</option>
            <option value="unmatched" ${state.filters.matchStrength === "unmatched" ? "selected" : ""}>Unmatched Only</option>
          </select>
        </div>
      </div>
    </section>

    <section class="section-card ${state.isScanning ? "scanning-active" : ""}" aria-label="Potential Matches">
      <div class="section-header">
        <div>
          <h2 class="section-title">
            <span>Potential Matches</span>
            <span class="badge badge-demo-surface">Demo Scoring</span>
          </h2>
          <p class="section-subtitle">
            Ranked lost/found pairs based on visual cues, description overlap, time window, and building proximity.
          </p>
        </div>
        <button type="button" class="btn btn-primary btn-sm" data-action="nav" data-view="matches">
          Open Match Workspace
        </button>
      </div>

      ${filteredMatches.length === 0 ? `
        <div class="callout callout-info">
          <span>🔎</span>
          <div>No potential matches match your current filters. Try clearing filters or submitting a new report.</div>
        </div>
      ` : `
        <div class="matches-grid">
          ${filteredMatches.map((m) => renderPotentialMatchCard(state, m)).join("")}
        </div>
      `}
    </section>

    <section class="section-card" aria-label="Recent Reports">
      <div class="section-header">
        <div>
          <h2 class="section-title">Recent Campus Reports (${filteredReports.length})</h2>
          <p class="section-subtitle">
            Personal contact details and concealed ownership clues are hidden from public listings.
          </p>
        </div>
      </div>

      ${filteredReports.length === 0 ? `
        <div class="callout callout-warning">
          <span>📂</span>
          <div>No campus reports matched those filters.</div>
        </div>
      ` : `
        <div class="reports-grid">
          ${filteredReports.map((r) => renderReportCard(state, r)).join("")}
        </div>
      `}
    </section>
  `;
}

function renderPotentialMatchCard(state, match) {
  const lostR = state.reports.find((r) => r.id === match.lostReportId);
  const foundR = state.reports.find((r) => r.id === match.foundReportId);
  if (!lostR || !foundR) return "";

  return `
    <article class="match-card">
      <div class="match-card-header">
        <span class="confidence-pill">✨ ${match.confidence}% Match · Demo</span>
        <span class="badge ${getStatusBadgeClass(match.verificationStatus)}">${escapeHtml(match.verificationStatus)}</span>
      </div>

      <div class="match-pair">
        <div class="match-item-mini">
          <div class="match-item-thumb">${renderItemMedia(lostR)}</div>
          <div class="match-item-meta">
            <span class="badge badge-lost" style="align-self:flex-start;">Lost</span>
            <span class="match-item-title">${escapeHtml(lostR.title)}</span>
            <span class="match-item-sub">${escapeHtml(lostR.building)} · ${escapeHtml(lostR.date)}</span>
          </div>
        </div>

        <div class="match-link-arrow" aria-hidden="true">↔</div>

        <div class="match-item-mini">
          <div class="match-item-thumb">${renderItemMedia(foundR)}</div>
          <div class="match-item-meta">
            <span class="badge badge-found" style="align-self:flex-start;">Found</span>
            <span class="match-item-title">${escapeHtml(foundR.title)}</span>
            <span class="match-item-sub">${escapeHtml(foundR.building)} · ${escapeHtml(foundR.date)}</span>
          </div>
        </div>
      </div>

      <div class="reason-chips">
        ${match.reasons.map((reason) => `<span class="chip">✓ ${escapeHtml(reason)}</span>`).join("")}
      </div>

      <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; flex-wrap:wrap;">
        <span style="font-size:0.79rem; font-weight:700; color:var(--text-muted);">
          Case ${escapeHtml(match.id)} · Human decision required
        </span>
        <button type="button" class="btn btn-primary btn-sm" data-action="open-match" data-match-id="${escapeHtml(match.id)}">
          Review Match &amp; Verify
        </button>
      </div>
    </article>
  `;
}

function renderReportCard(state, report) {
  const matchInfo = getReportMatchInfo(state, report.id);
  const matchBadge = matchInfo.count > 0
    ? `<span class="badge badge-demo-surface">✨ ${matchInfo.count} match · Top ${matchInfo.topConfidence}% (Demo)</span>`
    : `<span class="chip">Scanning for matches</span>`;

  return `
    <article class="report-card">
      <div class="report-card-media">
        ${renderItemMedia(report)}
        <div class="report-media-badges">
          <span class="badge ${report.type === "lost" ? "badge-lost" : "badge-found"}">
            ${report.type === "lost" ? "LOST" : "FOUND"}
          </span>
          <span class="badge ${getStatusBadgeClass(report.status)}">${escapeHtml(report.status)}</span>
        </div>
      </div>

      <div class="report-card-body">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:0.4rem;">
          <span class="chip">${escapeHtml(report.category)}</span>
          <span style="font-size:0.75rem; font-weight:800; color:var(--text-muted);">${escapeHtml(report.id)}</span>
        </div>

        <h3 class="report-card-title">${escapeHtml(report.title)}</h3>
        <p class="report-card-desc">${escapeHtml(report.description)}</p>

        <div class="report-meta-list">
          <span>📍 ${escapeHtml(report.building)}</span>
          <span>🗓️ ${escapeHtml(report.date)} · ${escapeHtml(report.timeWindow)}</span>
          <span>🔒 Contact &amp; secret clues protected</span>
        </div>

        <div class="report-card-footer">
          ${matchBadge}
          ${matchInfo.topMatch ? `
            <button type="button" class="btn btn-primary btn-sm" data-action="open-match" data-match-id="${escapeHtml(matchInfo.topMatch.id)}">
              Inspect Match
            </button>
          ` : `
            <button type="button" class="btn btn-ghost btn-sm" data-action="view-report-detail" data-report-id="${escapeHtml(report.id)}">
              Details
            </button>
          `}
        </div>
      </div>
    </article>
  `;
}

export function renderReportView(state, draft) {
  if (state.reportSubmissionResult) {
    const { report, intake, discoveredMatches } = state.reportSubmissionResult;
    return `
      <div class="wizard-shell">
        <section class="section-card">
          <div class="callout callout-success">
            <span aria-hidden="true">✅</span>
            <div>
              <strong>Report Submitted!</strong> Case ID <strong>${escapeHtml(report.id)}</strong> has been logged for ${escapeHtml(report.building)}.
            </div>
          </div>

          <div class="section-header">
            <div>
              <h1 class="section-title">Confirmation &amp; Demo Agent Triage</h1>
              <p class="section-subtitle">
                Personal contact info and your concealed verification detail are stored privately and excluded from public listings.
              </p>
            </div>
            <span class="badge ${report.type === "lost" ? "badge-lost" : "badge-found"}">
              ${report.type === "lost" ? "LOST REPORT" : "FOUND REPORT"}
            </span>
          </div>

          <div class="compare-grid">
            <div class="compare-item-card">
              <div class="compare-photo">${renderItemMedia(report)}</div>
              <div class="compare-body">
                <strong>${escapeHtml(report.title)}</strong>
                <span class="chip">${escapeHtml(report.category)}</span>
                <p style="margin:0; font-size:0.88rem; color:var(--text-secondary);">${escapeHtml(report.description)}</p>
                <span style="font-size:0.82rem; font-weight:700;">📍 ${escapeHtml(report.building)} · ${escapeHtml(report.date)}</span>
              </div>
            </div>

            <div class="section-card" style="box-shadow:none; background:var(--bg-surface-alt);">
              <h2 class="section-title" style="font-size:1.05rem;">🤖 Intake Agent Check (Demo)</h2>
              <p style="margin:0; font-size:0.86rem; font-weight:700;">${escapeHtml(intake.summary)}</p>
              <div style="display:flex; flex-direction:column; gap:0.35rem;">
                ${intake.checks.map((c) => `
                  <div style="font-size:0.83rem; font-weight:700;">
                    ${c.ok ? "✅" : "⚠️"} ${escapeHtml(c.label)}
                  </div>
                `).join("")}
              </div>
            </div>
          </div>

          <div class="section-card" style="box-shadow:none; background:var(--bg-surface-alt);">
            <h2 class="section-title" style="font-size:1.05rem;">✨ Matching Agent Scan Results (Demo)</h2>
            ${discoveredMatches.length > 0 ? `
              <p style="margin:0; font-size:0.88rem; font-weight:700;">
                Found ${discoveredMatches.length} potential match${discoveredMatches.length > 1 ? "es" : ""}! Top confidence: <strong>${discoveredMatches[0].confidence}% (Demo)</strong>.
              </p>
              <div style="display:flex; gap:0.75rem; flex-wrap:wrap;">
                <button type="button" class="btn btn-primary" data-action="open-match" data-match-id="${escapeHtml(discoveredMatches[0].id)}">
                  Review Top Match &amp; Verify
                </button>
                <button type="button" class="btn btn-ghost" data-action="nav" data-view="dashboard">
                  Return to Dashboard
                </button>
              </div>
            ` : `
              <p style="margin:0; font-size:0.88rem; font-weight:600; color:var(--text-secondary);">
                No high-confidence opposite reports matched yet. You will receive an in-app notification if a matching item is logged.
              </p>
              <div style="display:flex; gap:0.75rem; flex-wrap:wrap;">
                <button type="button" class="btn btn-primary" data-action="nav" data-view="dashboard">
                  Return to Dashboard
                </button>
                <button type="button" class="btn btn-ghost" data-action="start-report" data-report-type="lost">
                  Submit Another Report
                </button>
              </div>
            `}
          </div>
        </section>
      </div>
    `;
  }

  return `
    <div class="wizard-shell">
      <form id="report-item-form" class="section-card" novalidate>
        <div class="section-header">
          <div>
            <h1 class="section-title">Guided Item Report</h1>
            <p class="section-subtitle">
              Provide clear details so the Matching agent can surface candidates while protecting ownership secrets.
            </p>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" data-action="nav" data-view="dashboard">
            ← Back to Dashboard
          </button>
        </div>

        <div id="report-form-error" class="callout callout-danger" style="display:none;" role="alert"></div>

        <div class="form-group">
          <span class="form-label">1. Lost or Found Status</span>
          <div class="type-toggle-grid">
            <button
              type="button"
              class="type-choice-card ${draft.type === "lost" ? "selected" : ""}"
              data-action="draft-type"
              data-type="lost"
            >
              <span class="type-choice-title">❗ I lost something</span>
              <span class="type-choice-desc">Search for matching found items &amp; answer verification questions.</span>
            </button>
            <button
              type="button"
              class="type-choice-card ${draft.type === "found" ? "selected" : ""}"
              data-action="draft-type"
              data-type="found"
            >
              <span class="type-choice-title">✅ I found something</span>
              <span class="type-choice-desc">Log a found item safely without exposing secret details publicly.</span>
            </button>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="rpt-category">2. Item Category *</label>
            <select id="rpt-category" name="category" class="form-control" required>
              ${CATEGORIES.map((c) => `<option value="${c}" ${draft.category === c ? "selected" : ""}>${c}</option>`).join("")}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="rpt-title">Item Name / Short Title *</label>
            <input
              id="rpt-title"
              name="title"
              type="text"
              class="form-control"
              value="${escapeHtml(draft.title)}"
              placeholder="e.g., Navy Canvas Backpack or Silver Laptop"
              required
            />
          </div>
        </div>

        <div class="form-group">
          <label class="form-label" for="rpt-desc">
            <span>3. Public Description &amp; Visible Features *</span>
            <span class="label-hint">Shown on campus feed</span>
          </label>
          <textarea
            id="rpt-desc"
            name="description"
            class="form-control"
            placeholder="Describe color, brand, size, and general appearance (avoid personal IDs or secrets here)..."
            required
          >${escapeHtml(draft.description)}</textarea>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="rpt-public-feature">Visible Distinguishing Feature</label>
            <input
              id="rpt-public-feature"
              name="distinguishingPublic"
              type="text"
              class="form-control"
              value="${escapeHtml(draft.distinguishingPublic)}"
              placeholder="e.g., Gold sun sticker on top corner"
            />
          </div>
          <div class="form-group">
            <label class="form-label" for="rpt-private-clue">
              <span>Private Verification Clue *</span>
              <span class="label-hint">🔒 Hidden from public</span>
            </label>
            <input
              id="rpt-private-clue"
              name="privateVerificationTruth"
              type="text"
              class="form-control"
              value="${escapeHtml(draft.privateVerificationTruth)}"
              placeholder="e.g., Initials inside pocket, lock screen photo, or contents"
              required
            />
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="rpt-date">4. Date *</label>
            <input id="rpt-date" name="date" type="date" class="form-control" value="${escapeHtml(draft.date)}" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="rpt-time">Approximate Time Window *</label>
            <select id="rpt-time" name="timeWindow" class="form-control" required>
              <option value="Morning (8 AM – 12 PM)" ${draft.timeWindow === "Morning (8 AM – 12 PM)" ? "selected" : ""}>Morning (8 AM – 12 PM)</option>
              <option value="Afternoon (12 PM – 5 PM)" ${draft.timeWindow === "Afternoon (12 PM – 5 PM)" ? "selected" : ""}>Afternoon (12 PM – 5 PM)</option>
              <option value="Evening (5 PM – 9 PM)" ${draft.timeWindow === "Evening (5 PM – 9 PM)" ? "selected" : ""}>Evening (5 PM – 9 PM)</option>
              <option value="Late Night (9 PM – 12 AM)" ${draft.timeWindow === "Late Night (9 PM – 12 AM)" ? "selected" : ""}>Late Night (9 PM – 12 AM)</option>
            </select>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="rpt-campus">5. University Campus *</label>
            <select id="rpt-campus" name="campus" class="form-control" required>
              ${CAMPUSES.filter((c) => c.id !== "all").map((c) => `
                <option value="${c.id}" ${draft.campus === c.id ? "selected" : ""}>${escapeHtml(c.name)}</option>
              `).join("")}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="rpt-building">
              <span>Campus Building or Area *</span>
              <button type="button" class="btn btn-ghost btn-sm" style="min-height:28px; padding:0.15rem 0.55rem; font-size:0.76rem;" data-action="use-current-location-draft">
                📍 Use Current Location
              </button>
            </label>
            <select id="rpt-building" name="building" class="form-control" required>
              ${BUILDINGS.map((b) => `<option value="${b.id}" ${draft.building === b.id ? "selected" : ""}>${escapeHtml(b.label)}</option>`).join("")}
            </select>
            ${draft.gpsCoords ? `
              <span style="font-size:0.78rem; font-weight:700; color:var(--text-secondary);">
                📡 GPS Pin attached: ${escapeHtml(draft.gpsCoords)}
              </span>
            ` : ""}
          </div>
        </div>

        <div class="form-group">
          <label class="form-label" for="rpt-photo-input">
            <span>6. Optional Item Photo with Preview</span>
            <span class="label-hint">Upload image or select a realistic sample photo</span>
          </label>
          <div class="upload-dropzone">
            <div class="upload-preview-box">
              ${draft.imageDataUrl
                ? `<img src="${escapeHtml(draft.imageDataUrl)}" alt="Uploaded item preview" />`
                : ITEM_PHOTO_URLS[draft.artKey]
                  ? `<img src="${escapeHtml(ITEM_PHOTO_URLS[draft.artKey])}" alt="Sample item photo preview" />`
                  : getItemSvg(draft.artKey || "backpack")}
            </div>
            <div style="display:flex; gap:0.6rem; flex-wrap:wrap; justify-content:center;">
              <label class="btn btn-secondary btn-sm" for="rpt-photo-input" style="cursor:pointer;">
                📷 Choose Image File
              </label>
              <input id="rpt-photo-input" type="file" accept="image/*" class="sr-only" />
              ${draft.imageDataUrl ? `
                <button type="button" class="btn btn-ghost btn-sm" data-action="clear-draft-photo">Remove Uploaded Photo</button>
              ` : ""}
            </div>
            <div style="display:flex; gap:0.4rem; flex-wrap:wrap; justify-content:center;">
              ${SAMPLE_PHOTO_OPTIONS.map((opt) => `
                <button
                  type="button"
                  class="btn btn-ghost btn-sm"
                  data-action="pick-sample-art"
                  data-art="${opt.key}"
                >
                  ${escapeHtml(opt.label)}
                </button>
              `).join("")}
            </div>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label" for="rpt-contact">
            <span>7. Contact Preference</span>
            <span class="label-hint">Personal email/phone never shown publicly</span>
          </label>
          <select id="rpt-contact" name="contactPreference" class="form-control">
            <option value="In-app campus messaging only" ${draft.contactPreference === "In-app campus messaging only" ? "selected" : ""}>In-app campus messaging only</option>
            <option value="Masked campus email relay" ${draft.contactPreference === "Masked campus email relay" ? "selected" : ""}>Masked campus email relay</option>
            <option value="Campus Security Desk handoff" ${draft.contactPreference === "Campus Security Desk handoff" ? "selected" : ""}>Campus Security Desk handoff only</option>
          </select>
        </div>

        <div style="display:flex; justify-content:flex-end; gap:0.75rem; flex-wrap:wrap; padding-top:0.5rem;">
          <button type="button" class="btn btn-ghost" data-action="nav" data-view="dashboard">Cancel</button>
          <button type="submit" class="btn btn-primary btn-lg">Submit Report &amp; Run Demo Matcher</button>
        </div>
      </form>
    </div>
  `;
}

export function renderMatchesView(state) {
  const matches = state.matches;
  const activeMatch = matches.find((m) => m.id === state.selectedMatchId) || matches[0];

  if (!activeMatch) {
    return `
      <section class="section-card">
        <h1 class="section-title">Matches &amp; Ownership Verification</h1>
        <p>No matches available yet. Submit a lost or found report to trigger the demo matcher.</p>
      </section>
    `;
  }

  const lostR = state.reports.find((r) => r.id === activeMatch.lostReportId);
  const foundR = state.reports.find((r) => r.id === activeMatch.foundReportId);
  const effectiveStatus = activeMatch.returned ? "Returned" : activeMatch.verificationStatus;

  return `
    <section class="section-card">
      <div class="section-header">
        <div>
          <h1 class="section-title">Match Review &amp; Ownership Verification</h1>
          <p class="section-subtitle">
            Select a match candidate to inspect signals, verify ownership privately, and coordinate safe campus pickup.
          </p>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" data-action="toggle-reviewer-mode">
          🛡️ Reviewer Mode: <strong>${state.reviewerMode ? "ON (Staff/Finder)" : "OFF (Public/Claimant)"}</strong>
        </button>
      </div>

      <div class="match-selector-list">
        ${matches.map((m) => {
          const lr = state.reports.find((r) => r.id === m.lostReportId);
          const isSelected = m.id === activeMatch.id;
          const label = m.returned ? "Returned" : m.verificationStatus;
          return `
            <button
              type="button"
              class="btn btn-sm match-selector-btn ${isSelected ? "btn-primary" : "btn-ghost"}"
              data-action="select-match"
              data-match-id="${escapeHtml(m.id)}"
            >
              <span>${escapeHtml(lr?.title || m.id)}</span>
              <span>(${m.confidence}% · ${escapeHtml(label)})</span>
            </button>
          `;
        }).join("")}
      </div>
    </section>

    <div class="callout callout-warning" role="note">
      <span aria-hidden="true">⚖️</span>
      <div>
        <strong>Human Decision Required:</strong> A suggested match and its <strong>demo</strong> confidence score do not prove ownership.
        Private identifying details and verification answers are withheld from public views, and a person (finder or campus staff) makes the final handoff decision.
      </div>
    </div>

    <div class="case-layout">
      <div style="display:flex; flex-direction:column; gap:1.25rem;">
        <section class="section-card">
          <div class="section-header">
            <div>
              <h2 class="section-title">Case ${escapeHtml(activeMatch.id)} Comparison</h2>
              <p class="section-subtitle">Side-by-side Lost &amp; Found reports with privacy redaction active.</p>
            </div>
            <div style="display:flex; gap:0.5rem; align-items:center; flex-wrap:wrap;">
              <span class="confidence-pill">✨ ${activeMatch.confidence}% Demo Score</span>
              <span class="badge ${getStatusBadgeClass(effectiveStatus)}">${escapeHtml(effectiveStatus)}</span>
            </div>
          </div>

          <div class="compare-grid">
            ${[
              { label: "LOST REPORT", badge: "badge-lost", item: lostR },
              { label: "FOUND REPORT", badge: "badge-found", item: foundR }
            ].map(({ label, badge, item }) => item ? `
              <article class="compare-item-card">
                <div class="compare-photo">${renderItemMedia(item)}</div>
                <div class="compare-body">
                  <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem;">
                    <span class="badge ${badge}">${label}</span>
                    <span style="font-size:0.76rem; font-weight:800; color:var(--text-muted);">${escapeHtml(item.id)}</span>
                  </div>
                  <h3 style="margin:0; font-size:1.05rem; font-weight:800;">${escapeHtml(item.title)}</h3>
                  <p style="margin:0; font-size:0.86rem; font-weight:600; color:var(--text-secondary);">${escapeHtml(item.description)}</p>
                  <div class="report-meta-list">
                    <span>✨ Public note: ${escapeHtml(item.distinguishingPublic || "None listed")}</span>
                    <span>📍 ${escapeHtml(item.building)} (${escapeHtml(getCampusName(item.campus))})</span>
                    <span>🗓️ ${escapeHtml(item.date)} · ${escapeHtml(item.timeWindow)}</span>
                    <span>💬 Contact pref: ${escapeHtml(item.contactPreference)}</span>
                  </div>
                  <div class="redacted-box">
                    🔒 Private contact &amp; concealed verification clues hidden from public view
                  </div>
                </div>
              </article>
            ` : "").join("")}
          </div>

          <div>
            <h3 style="margin:0 0 0.65rem; font-size:0.98rem; font-weight:800;">
              Why the system suggested this match (Demo Signals)
            </h3>
            <div class="signal-bars">
              ${[
                { name: "Visual Similarity", val: activeMatch.signals.visual },
                { name: "Description Overlap", val: activeMatch.signals.description },
                { name: "Time Proximity", val: activeMatch.signals.time },
                { name: "Location Proximity", val: activeMatch.signals.location }
              ].map((s) => `
                <div class="signal-item">
                  <div class="signal-row">
                    <span>${s.name}</span>
                    <span>${s.val}%</span>
                  </div>
                  <div class="progress-track">
                    <div class="progress-fill" style="width:${s.val}%"></div>
                  </div>
                </div>
              `).join("")}
            </div>
            <div class="reason-chips" style="margin-top:0.75rem;">
              ${activeMatch.reasons.map((r) => `<span class="chip">✓ ${escapeHtml(r)}</span>`).join("")}
            </div>
          </div>
        </section>

        ${renderVerificationSection(state, activeMatch, foundR)}
        ${renderHandoffSection(state, activeMatch)}
      </div>

      <aside class="section-card" aria-label="Coordinated Agent Workflow">
        <div class="section-header">
          <div>
            <h2 class="section-title">Coordinated Agent Workflow</h2>
            <p class="section-subtitle">4-stage recovery pipeline · Demo agent telemetry</p>
          </div>
        </div>

        <div class="agent-timeline">
          ${activeMatch.timeline.map((step, idx) => {
            const cls = step.status === "Completed" ? "completed" : step.status === "Waiting" || step.status === "Skipped" ? "waiting" : "active";
            const badgeCls = step.status === "Completed" ? "badge-verified" : step.status === "Active" ? "badge-awaiting" : "badge-rejected";
            return `
              <div class="agent-step ${cls}">
                <div class="agent-step-icon">${idx + 1}</div>
                <div>
                  <div class="agent-step-head">
                    <span class="agent-role-name">${escapeHtml(step.role)}</span>
                    <span class="badge ${badgeCls}">${escapeHtml(step.status)}</span>
                  </div>
                  <p class="agent-step-desc">${escapeHtml(step.summary)}</p>
                  <div class="agent-step-time">${escapeHtml(step.timestamp)}</div>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      </aside>
    </div>
  `;
}

function renderVerificationSection(state, match, foundR) {
  if (match.returned) {
    return `
      <section class="section-card">
        <div class="callout callout-success">
          <span>🤝</span>
          <div>
            <strong>Ownership Verified &amp; Item Returned</strong> (${escapeHtml(match.returnedAt || "Completed")}).
            This case is archived and private answers remain protected.
          </div>
        </div>
      </section>
    `;
  }

  return `
    <section class="section-card" aria-label="Verify Ownership">
      <div class="section-header">
        <div>
          <h2 class="section-title">Verify Ownership</h2>
          <p class="section-subtitle">
            Item-specific questions protect against false claims. Answers are shared privately only with the finder or campus staff.
          </p>
        </div>
        <span class="badge ${getStatusBadgeClass(match.verificationStatus)}">${escapeHtml(match.verificationStatus)}</span>
      </div>

      ${match.verificationStatus === "Awaiting response" ? `
        <form id="verification-answers-form" data-match-id="${escapeHtml(match.id)}" class="form-group" style="gap:0.9rem;">
          ${match.questions.map((q, idx) => `
            <div class="form-group">
              <label class="form-label" for="vq-${escapeHtml(q.id)}">
                <span>Question ${idx + 1}: ${escapeHtml(q.prompt)}</span>
              </label>
              <input
                id="vq-${escapeHtml(q.id)}"
                name="${escapeHtml(q.id)}"
                type="text"
                class="form-control"
                placeholder="Enter specific detail only the owner would know..."
                required
              />
            </div>
          `).join("")}
          <div id="verify-form-error" class="callout callout-danger" style="display:none;" role="alert"></div>
          <div>
            <button type="submit" class="btn btn-primary">Submit Answers Privately for Review</button>
          </div>
        </form>
      ` : ""}

      ${match.submittedAnswers ? `
        <div class="callout callout-info">
          <span>🔐</span>
          <div>
            <strong>Verification Response Logged</strong> (${escapeHtml(match.submittedAnswers.submittedAt)} by ${escapeHtml(match.submittedAnswers.claimantAlias)}).
            ${state.reviewerMode
              ? "Private Reviewer Mode is active — inspect answers below."
              : "Claimant answers are hidden from public view while Finder / Campus Staff reviews them."}
          </div>
        </div>
      ` : ""}

      ${match.reviewerNotes ? `
        <div style="font-size:0.86rem; font-weight:700; color:var(--text-secondary);">
          📝 Reviewer note: ${escapeHtml(match.reviewerNotes)}
        </div>
      ` : ""}

      ${state.reviewerMode ? `
        <div class="reviewer-panel">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; flex-wrap:wrap;">
            <strong>🛡️ Private Reviewer Panel (Finder / Campus Staff Only)</strong>
            <span class="chip">Protected View</span>
          </div>

          <div style="background:var(--bg-surface); color:var(--text-primary); padding:0.8rem; border-radius:12px; border:1.5px solid var(--border-color);">
            <div style="font-size:0.8rem; font-weight:800; color:var(--text-muted); margin-bottom:0.25rem;">
              FOUND REPORT CONCEALED GROUND TRUTH (${escapeHtml(foundR?.id || "")}):
            </div>
            <div style="font-weight:700; font-size:0.9rem;">
              ${escapeHtml(foundR?.privateVerificationTruth || "No private clue recorded.")}
            </div>
          </div>

          ${match.submittedAnswers ? `
            <div style="background:var(--bg-surface); color:var(--text-primary); padding:0.8rem; border-radius:12px; border:1.5px solid var(--border-color); display:flex; flex-direction:column; gap:0.45rem;">
              <div style="font-size:0.8rem; font-weight:800; color:var(--text-muted);">CLAIMANT SUBMITTED ANSWERS:</div>
              ${match.questions.map((q) => `
                <div style="font-size:0.88rem;">
                  <strong>${escapeHtml(q.prompt)}</strong><br/>
                  <span>→ ${escapeHtml(match.submittedAnswers[q.id] || "(No answer)")}</span>
                </div>
              `).join("")}
            </div>
          ` : `
            <div style="font-size:0.86rem; font-weight:700;">Waiting for claimant to submit answers before final approval, or mark Not a match if items clearly differ.</div>
          `}

          <div class="form-group">
            <label class="form-label" for="reviewer-note-input" style="color:inherit;">Optional Reviewer Decision Note</label>
            <input id="reviewer-note-input" type="text" class="form-control" placeholder="e.g., Sticker and calculator details match physical item" />
          </div>

          <div style="display:flex; gap:0.6rem; flex-wrap:wrap;">
            <button type="button" class="btn btn-success btn-sm" data-action="review-decision" data-match-id="${escapeHtml(match.id)}" data-decision="verify">
              ✓ Approve &amp; Verify Ownership
            </button>
            <button type="button" class="btn btn-ghost btn-sm" data-action="review-decision" data-match-id="${escapeHtml(match.id)}" data-decision="more_info">
              Keep Under Review
            </button>
            <button type="button" class="btn btn-danger btn-sm" data-action="review-decision" data-match-id="${escapeHtml(match.id)}" data-decision="reject">
              ✕ Reject — Not a Match
            </button>
          </div>
        </div>
      ` : `
        <div style="display:flex; align-items:center; justify-content:space-between; gap:0.75rem; flex-wrap:wrap; padding-top:0.25rem;">
          <span style="font-size:0.83rem; font-weight:700; color:var(--text-muted);">
            Testing as Finder or Campus Staff? Enable Private Reviewer Mode to inspect answers &amp; decide.
          </span>
          <button type="button" class="btn btn-ghost btn-sm" data-action="toggle-reviewer-mode">
            Enable Reviewer Mode
          </button>
        </div>
      `}
    </section>
  `;
}

function renderHandoffSection(state, match) {
  if (match.verificationStatus !== "Verified" || match.returned) return "";

  const currentLocId = match.handoff?.locationId || PICKUP_LOCATIONS[0].id;
  const currentWindow = match.handoff?.window || PICKUP_WINDOWS[0];

  return `
    <section class="handoff-panel" aria-label="Safe Campus Handoff">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; flex-wrap:wrap;">
        <h2 class="section-title" style="font-size:1.12rem; color:inherit;">🤝 Safe Campus Handoff Panel</h2>
        <span class="badge badge-verified">${match.handoff?.confirmed ? "Pickup Scheduled" : "Ready to Schedule"}</span>
      </div>
      <p style="margin:0; font-size:0.88rem; font-weight:700;">
        Coordination agent recommends meeting only at staffed public campus counters during daytime or security hours.
      </p>

      <form id="handoff-plan-form" data-match-id="${escapeHtml(match.id)}" class="form-row">
        <div class="form-group">
          <label class="form-label" for="handoff-location" style="color:inherit;">Public Campus Pickup Location</label>
          <select id="handoff-location" name="locationId" class="form-control">
            ${PICKUP_LOCATIONS.map((loc) => {
              const dist = getDistanceMeters(
                state.currentLocation.lat,
                state.currentLocation.lng,
                loc.lat,
                loc.lng
              );
              const walkMins = Math.max(1, Math.round(dist / 78));
              return `
                <option value="${loc.id}" ${currentLocId === loc.id ? "selected" : ""}>
                  ${escapeHtml(loc.name)} · ~${dist}m (${walkMins} min walk) · ${escapeHtml(loc.hours)}
                </option>
              `;
            }).join("")}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label" for="handoff-window" style="color:inherit;">Available Time Window</label>
          <select id="handoff-window" name="window" class="form-control">
            ${PICKUP_WINDOWS.map((w) => `
              <option value="${escapeHtml(w)}" ${currentWindow === w ? "selected" : ""}>${escapeHtml(w)}</option>
            `).join("")}
          </select>
        </div>
        <div style="grid-column: 1 / -1; display:flex; gap:0.75rem; flex-wrap:wrap; margin-top:0.25rem;">
          <button type="submit" class="btn btn-primary">
            ${match.handoff?.confirmed ? "Update Pickup Plan" : "Confirm Pickup Plan"}
          </button>
          <button type="button" class="btn btn-success" data-action="mark-returned" data-match-id="${escapeHtml(match.id)}">
            ✓ Mark as Returned
          </button>
        </div>
      </form>
    </section>
  `;
}

export function renderHistoryView(state) {
  const userReports = state.reports.filter((r) => r.reporterId === "demo-user");
  const returnedMatches = state.matches.filter((m) => m.returned);

  return `
    <section class="section-card">
      <div class="section-header">
        <div>
          <h1 class="section-title">Report History &amp; Returned Items</h1>
          <p class="section-subtitle">Track your submitted reports, active verification cases, and completed campus returns.</p>
        </div>
        <button type="button" class="btn btn-primary btn-sm" data-action="start-report" data-report-type="lost">
          + New Report
        </button>
      </div>

      <h2 class="section-title" style="font-size:1.06rem;">Your Submitted Reports (${userReports.length})</h2>
      <div class="history-list">
        ${userReports.map((r) => {
          const info = getReportMatchInfo(state, r.id);
          return `
            <div class="history-row">
              <div class="history-left">
                <div class="match-item-thumb">${renderItemMedia(r)}</div>
                <div>
                  <div style="display:flex; gap:0.4rem; align-items:center; flex-wrap:wrap;">
                    <span class="badge ${r.type === "lost" ? "badge-lost" : "badge-found"}">${r.type.toUpperCase()}</span>
                    <span class="badge ${getStatusBadgeClass(r.status)}">${escapeHtml(r.status)}</span>
                    <span style="font-size:0.76rem; font-weight:800; color:var(--text-muted);">${escapeHtml(r.id)}</span>
                  </div>
                  <div style="font-weight:800; font-size:0.98rem; margin-top:0.2rem;">${escapeHtml(r.title)}</div>
                  <div style="font-size:0.82rem; font-weight:600; color:var(--text-muted);">
                    📍 ${escapeHtml(r.building)} · 🗓️ ${escapeHtml(r.date)} · ${escapeHtml(r.timeWindow)}
                  </div>
                </div>
              </div>
              <div style="display:flex; gap:0.5rem; align-items:center;">
                ${info.topMatch ? `
                  <button type="button" class="btn btn-primary btn-sm" data-action="open-match" data-match-id="${escapeHtml(info.topMatch.id)}">
                    Open Case (${info.topConfidence}% Demo)
                  </button>
                ` : `<span class="chip">Monitoring</span>`}
              </div>
            </div>
          `;
        }).join("")}
      </div>

      <h2 class="section-title" style="font-size:1.06rem; margin-top:0.75rem;">Returned Items Archive (${returnedMatches.length})</h2>
      ${returnedMatches.length === 0 ? `
        <div class="callout callout-info"><span>📦</span><div>No items marked as returned yet.</div></div>
      ` : `
        <div class="history-list">
          ${returnedMatches.map((m) => {
            const lostR = state.reports.find((r) => r.id === m.lostReportId);
            return `
              <div class="history-row">
                <div class="history-left">
                  <div class="match-item-thumb">${lostR ? renderItemMedia(lostR) : ""}</div>
                  <div>
                    <div style="display:flex; gap:0.4rem; align-items:center; flex-wrap:wrap;">
                      <span class="badge badge-returned">Returned</span>
                      <span class="chip">${escapeHtml(m.id)}</span>
                    </div>
                    <div style="font-weight:800; font-size:0.98rem; margin-top:0.2rem;">${escapeHtml(lostR?.title || "Recovered Item")}</div>
                    <div style="font-size:0.82rem; font-weight:600; color:var(--text-muted);">
                      🏫 Returned at ${escapeHtml(m.handoff?.locationName || "Campus Lost & Found")} · ${escapeHtml(m.returnedAt || "")}
                    </div>
                  </div>
                </div>
                <button type="button" class="btn btn-ghost btn-sm" data-action="open-match" data-match-id="${escapeHtml(m.id)}">
                  View Case Timeline
                </button>
              </div>
            `;
          }).join("")}
        </div>
      `}
    </section>
  `;
}

export function renderReportDetailModal(state) {
  if (!state.selectedReportModalId) return "";
  const report = state.reports.find((r) => r.id === state.selectedReportModalId);
  if (!report) return "";

  return `
    <div class="modal-backdrop" data-action="close-modal">
      <div class="modal-card" role="dialog" aria-modal="true" aria-label="Report Details" onclick="event.stopPropagation()">
        <div class="section-header">
          <div style="display:flex; gap:0.45rem; align-items:center;">
            <span class="badge ${report.type === "lost" ? "badge-lost" : "badge-found"}">${report.type.toUpperCase()}</span>
            <span class="badge ${getStatusBadgeClass(report.status)}">${escapeHtml(report.status)}</span>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" data-action="close-modal">✕ Close</button>
        </div>

        <div class="compare-photo" style="border-radius:14px; border:1.5px solid var(--border-color);">
          ${renderItemMedia(report)}
        </div>

        <h2 style="margin:0; font-size:1.25rem; font-weight:800;">${escapeHtml(report.title)}</h2>
        <p style="margin:0; font-size:0.92rem; font-weight:600; color:var(--text-secondary);">${escapeHtml(report.description)}</p>

        <div class="report-meta-list">
          <span>🏷️ Category: ${escapeHtml(report.category)}</span>
          <span>✨ Visible feature: ${escapeHtml(report.distinguishingPublic || "None")}</span>
          <span>📍 Building: ${escapeHtml(report.building)} (${escapeHtml(getCampusName(report.campus))})</span>
          <span>🗓️ Date &amp; Time: ${escapeHtml(report.date)} · ${escapeHtml(report.timeWindow)}</span>
          <span>💬 Contact preference: ${escapeHtml(report.contactPreference)}</span>
        </div>

        <div class="redacted-box">
          🔒 Private contact details and concealed verification clues are never exposed publicly.
        </div>
      </div>
    </div>
  `;
}
