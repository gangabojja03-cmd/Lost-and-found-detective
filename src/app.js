import { createStore } from "./state.js";
import {
  renderDashboardView,
  renderHistoryView,
  renderLoginView,
  renderMatchesView,
  renderReportDetailModal,
  renderReportView,
  renderTopbar
} from "./components.js";

const store = createStore();
const appRoot = document.getElementById("app");

let reportDraft = createEmptyDraft("lost");
let reportDraftFile = null;

function createEmptyDraft(type = "lost") {
  return {
    type,
    category: "Bags & Backpacks",
    title: "",
    description: "",
    distinguishingPublic: "",
    privateVerificationTruth: "",
    date: "2026-12-09",
    timeWindow: "Afternoon (12 PM – 5 PM)",
    campus: "north",
    building: "Main Library",
    gpsCoords: "",
    artKey: "backpack",
    imageDataUrl: "",
    contactPreference: "In-app campus messaging only"
  };
}

function syncDraftFromDom() {
  const form = document.getElementById("report-item-form");
  if (!form) return;
  reportDraft.category = form.elements.category?.value || reportDraft.category;
  reportDraft.title = form.elements.title?.value || "";
  reportDraft.description = form.elements.description?.value || "";
  reportDraft.distinguishingPublic = form.elements.distinguishingPublic?.value || "";
  reportDraft.privateVerificationTruth = form.elements.privateVerificationTruth?.value || "";
  reportDraft.date = form.elements.date?.value || reportDraft.date;
  reportDraft.timeWindow = form.elements.timeWindow?.value || reportDraft.timeWindow;
  reportDraft.campus = form.elements.campus?.value || reportDraft.campus;
  reportDraft.building = form.elements.building?.value || reportDraft.building;
  reportDraft.contactPreference = form.elements.contactPreference?.value || reportDraft.contactPreference;
}

function renderApp() {
  const { state } = store;

  // Preserve search focus if user is typing in #filter-search
  const activeId = document.activeElement?.id;
  const selectionStart = document.activeElement?.selectionStart;
  const selectionEnd = document.activeElement?.selectionEnd;

  if (!state.user) {
    appRoot.innerHTML = renderLoginView(state);
    return;
  }

  let bodyHtml = "";
  if (state.activeView === "dashboard") {
    bodyHtml = renderDashboardView(state);
  } else if (state.activeView === "report") {
    bodyHtml = renderReportView(state, reportDraft);
  } else if (state.activeView === "matches") {
    bodyHtml = renderMatchesView(state);
  } else if (state.activeView === "history") {
    bodyHtml = renderHistoryView(state);
  }

  appRoot.innerHTML = `
    ${renderTopbar(state)}
    <main class="main-content">
      ${bodyHtml}
    </main>
    ${renderReportDetailModal(state)}
  `;

  if (activeId) {
    const restored = document.getElementById(activeId);
    if (restored) {
      restored.focus();
      if (typeof selectionStart === "number" && restored.setSelectionRange) {
        try {
          restored.setSelectionRange(selectionStart, selectionEnd);
        } catch (e) {}
      }
    }
  }
}

store.subscribe(renderApp);
renderApp();

// Click Event Delegation
document.addEventListener("click", (event) => {
  const target = event.target.closest("[data-action]");

  // Close open dropdowns if clicking outside dropdown menus
  if (!event.target.closest(".profile-menu-wrap")) {
    if (store.state.showNotifications || store.state.showProfileMenu) {
      store.state.showNotifications = false;
      store.state.showProfileMenu = false;
      renderApp();
    }
  }

  if (!target) return;
  const action = target.dataset.action;

  switch (action) {
    case "toggle-theme":
      store.toggleTheme();
      break;

    case "switch-auth-mode":
      store.state.authMode = target.dataset.mode === "signup" ? "signup" : "signin";
      store.state.authError = "";
      store.state.authSuccess = "";
      renderApp();
      break;

    case "fill-demo-email":
      store.state.googleEmail = target.dataset.email || "alex.rivera@campus.edu";
      store.state.authError = "";
      renderApp();
      break;

    case "fill-demo-phone":
      store.state.phoneCountry = "+1";
      store.state.phoneNumber = "555 234 8910";
      store.state.authError = "";
      renderApp();
      break;

    case "nav": {
      const view = target.dataset.view;
      if (view === "report") {
        store.state.reportSubmissionResult = null;
      }
      store.setView(view);
      break;
    }

    case "start-report": {
      const type = target.dataset.reportType === "found" ? "found" : "lost";
      reportDraft = createEmptyDraft(type);
      reportDraftFile = null;
      store.setView("report", { reportType: type });
      break;
    }

    case "draft-type":
      syncDraftFromDom();
      reportDraft.type = target.dataset.type === "found" ? "found" : "lost";
      renderApp();
      break;

    case "pick-sample-art":
      syncDraftFromDom();
      reportDraft.artKey = target.dataset.art || "backpack";
      reportDraft.imageDataUrl = "";
      reportDraftFile = null;
      renderApp();
      break;

    case "clear-draft-photo":
      syncDraftFromDom();
      reportDraft.imageDataUrl = "";
      reportDraftFile = null;
      renderApp();
      break;

    case "toggle-notifications":
      store.state.showNotifications = !store.state.showNotifications;
      store.state.showProfileMenu = false;
      renderApp();
      break;

    case "toggle-profile-menu":
      store.state.showProfileMenu = !store.state.showProfileMenu;
      store.state.showNotifications = false;
      renderApp();
      break;

    case "mark-all-read":
      store.markAllNotificationsRead();
      break;

    case "open-notification": {
      const notifId = target.dataset.notifId;
      const matchId = target.dataset.matchId;
      store.markNotificationRead(notifId);
      if (matchId) {
        store.setView("matches", { matchId });
      }
      break;
    }

    case "open-match":
    case "select-match": {
      const matchId = target.dataset.matchId;
      store.setView("matches", { matchId });
      break;
    }

    case "view-report-detail":
      store.state.selectedReportModalId = target.dataset.reportId;
      renderApp();
      break;

    case "close-modal":
      store.state.selectedReportModalId = null;
      renderApp();
      break;

    case "clear-filters":
      store.clearFilters();
      break;

    case "toggle-reviewer-mode":
      store.toggleReviewerMode();
      break;

    case "detect-location":
      store.detectCurrentLocation();
      break;

    case "sim-location":
      store.setDemoLocation(target.dataset.building);
      break;

    case "filter-nearest":
      store.updateFilter("location", store.state.currentLocation.nearestBuilding);
      store.showToast(`Filtered reports near ${store.state.currentLocation.nearestBuilding}`);
      break;

    case "run-live-scan":
      store.runLiveScan();
      break;

    case "use-current-location-draft":
      syncDraftFromDom();
      store.detectCurrentLocation((loc) => {
        reportDraft.campus = loc.nearestCampus;
        reportDraft.building = loc.nearestBuilding;
        reportDraft.gpsCoords = `${loc.lat}, ${loc.lng} (${loc.nearestBuilding})`;
        renderApp();
      });
      break;

    case "review-decision": {
      const matchId = target.dataset.matchId;
      const decision = target.dataset.decision;
      const noteInput = document.getElementById("reviewer-note-input");
      store.reviewMatchDecision(matchId, decision, noteInput?.value || "");
      break;
    }

    case "mark-returned": {
      const matchId = target.dataset.matchId;
      store.markMatchReturned(matchId);
      break;
    }

    case "reset-demo":
      store.resetDemoData();
      break;

    case "sign-out":
      store.signOut();
      break;
  }
});

// Form Submissions
document.addEventListener("submit", (event) => {
  const form = event.target;

  if (form.id === "email-auth-form") {
    event.preventDefault();
    const email = form.elements.email?.value || "";
    const password = form.elements.password?.value || "";
    const fullName = form.elements.fullName?.value || "";
    if (store.state.authMode === "signup") {
      store.signUpWithEmail(email, password, fullName);
    } else {
      store.loginWithEmail(email, password);
    }
    return;
  }

  if (form.id === "phone-send-form") {
    event.preventDefault();
    const country = form.elements.phoneCountry.value;
    const phone = form.elements.phoneNumber.value;
    store.sendDemoOtp(country, phone);
    return;
  }

  if (form.id === "phone-verify-form") {
    event.preventDefault();
    const code = form.elements.otpCode.value;
    store.state.otpInput = code;
    store.verifyDemoOtp(code);
    return;
  }

  if (form.id === "report-item-form") {
    event.preventDefault();
    syncDraftFromDom();
    const errBox = document.getElementById("report-form-error");

    const errors = [];
    if (!reportDraft.title.trim()) errors.push("Item name is required.");
    if (reportDraft.description.trim().length < 8) errors.push("Please add a short description (at least 8 characters).");
    if (!reportDraft.privateVerificationTruth.trim()) errors.push("Please add a private verification clue so ownership can be confirmed safely.");
    if (!reportDraft.date) errors.push("Date is required.");

    if (errors.length > 0) {
      if (errBox) {
        errBox.style.display = "flex";
        errBox.innerHTML = `<strong>Please fix:</strong> ${errors.join(" ")}`;
        errBox.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      return;
    }

    store.submitReport(
      { ...reportDraft, gpsLat: store.state.currentLocation?.lat, gpsLng: store.state.currentLocation?.lng },
      reportDraftFile
    );
    reportDraft = createEmptyDraft("lost");
    reportDraftFile = null;
    return;
  }

  if (form.id === "verification-answers-form") {
    event.preventDefault();
    const matchId = form.dataset.matchId;
    const match = store.state.matches.find((m) => m.id === matchId);
    if (!match) return;

    const answers = {};
    let missing = false;
    for (const q of match.questions) {
      const val = (form.elements[q.id]?.value || "").trim();
      if (!val) missing = true;
      answers[q.id] = val;
    }

    if (missing) {
      const err = document.getElementById("verify-form-error");
      if (err) {
        err.style.display = "flex";
        err.textContent = "Please answer all ownership verification questions before submitting.";
      }
      return;
    }

    store.submitVerificationAnswers(matchId, answers);
    return;
  }

  if (form.id === "handoff-plan-form") {
    event.preventDefault();
    const matchId = form.dataset.matchId;
    const locationId = form.elements.locationId.value;
    const windowSlot = form.elements.window.value;
    store.confirmPickupPlan(matchId, locationId, windowSlot);
  }
});

// Change & Input Events (Filters, Campus Selector, File Upload)
document.addEventListener("change", (event) => {
  const target = event.target;

  if (target.dataset.action === "change-campus") {
    store.setCampus(target.value);
    return;
  }

  if (target.dataset.filter) {
    store.updateFilter(target.dataset.filter, target.value);
    return;
  }

  if (target.id === "rpt-photo-input" && target.files && target.files[0]) {
    syncDraftFromDom();
    const file = target.files[0];
    reportDraftFile = file;
    const reader = new FileReader();
    reader.onload = () => {
      reportDraft.imageDataUrl = String(reader.result || "");
      renderApp();
      store.showToast("Image preview loaded");
    };
    reader.readAsDataURL(file);
  }
});

document.addEventListener("input", (event) => {
  const target = event.target;
  if (target.id === "filter-search") {
    store.updateFilter("search", target.value);
  } else if (target.id === "google-email-input") {
    store.state.googleEmail = target.value;
  } else if (target.id === "phone-number-input") {
    store.state.phoneNumber = target.value;
  } else if (target.id === "otp-code-input") {
    store.state.otpInput = target.value;
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (store.state.selectedReportModalId || store.state.showNotifications || store.state.showProfileMenu) {
      store.state.selectedReportModalId = null;
      store.state.showNotifications = false;
      store.state.showProfileMenu = false;
      renderApp();
    }
  }
});

// Subtle real-time activity ticker rotation without disturbing inputs or modals
setInterval(() => {
  if (!store.state.user || store.state.activeView !== "dashboard") return;
  store.state.liveTickerIndex = (store.state.liveTickerIndex + 1) % store.state.liveTickerMessages.length;
  const ticker = document.querySelector(".live-ticker-content span:last-child");
  if (ticker) {
    ticker.textContent = store.state.liveTickerMessages[store.state.liveTickerIndex];
  }
}, 5000);
