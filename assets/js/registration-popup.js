
import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";

import {
  getDatabase,
  ref,
  push,
  set
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyAxxvbQlbvqtedhoicrijzAlljIjKeejWw",
  authDomain: "grind-treager.firebaseapp.com",
  databaseURL: "https://grind-treager-default-rtdb.firebaseio.com",
  projectId: "grind-treager",
  storageBucket: "grind-treager.firebasestorage.app",
  messagingSenderId: "236334920342",
  appId: "1:236334920342:web:5ae959f81b41541f5608b7"
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const db = getDatabase(app);

const $ = id => document.getElementById(id);

const modal = $("registrationModal");
const form = $("registrationForm");
const submitBtn = $("regSubmit");
const message = $("regMessage");
const qrImage = $("regQrImage");
const qrFallback = $("regQrFallback");

let currentTournament = null;
let submitting = false;

// Paste your deployed Apps Script Web App URL here.
const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzhZNLx7lO2ryd_eCWcKvXMuuX7X0usIUWmTvM0clgNx9YedCJSI5_X4BnVJOmRVMJrjQ/exec";

function openPopup() {
  const current = window.GT_CURRENT_TOURNAMENT;

  if (!current || !current.data) {
    alert("Tournament information is still loading. Please try again.");
    return;
  }

  currentTournament = current;

  const t = current.data;

  $("regTournamentName").textContent = t.name || "GT Tournament";
  $("regFee").textContent = "₹" + (t.entryFee ?? t.entry ?? "TBA");

  const qrUrl = String(t.qrUrl || "").trim();

  qrImage.style.display = qrUrl ? "block" : "none";
  qrFallback.style.display = qrUrl ? "none" : "block";
  qrImage.src = "";

  if (qrUrl) {
    qrImage.src = qrUrl;
  }

  message.textContent = "";
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  document.body.classList.add("registration-open");
}

function closePopup() {
  if (submitting) return;

  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
  document.body.classList.remove("registration-open");
}

$("registerBtn")?.addEventListener("click", event => {
  event.preventDefault();
  openPopup();
});

document.querySelectorAll("[data-close-registration]").forEach(button => {
  button.addEventListener("click", closePopup);
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape" && modal.classList.contains("open")) {
    closePopup();
  }
});

qrImage.addEventListener("error", () => {
  qrImage.style.display = "none";
  qrFallback.style.display = "block";
  qrFallback.textContent = "QR image could not be loaded. Contact the organizer.";
});

form.addEventListener("submit", async event => {
  event.preventDefault();

  if (submitting) return;

  if (!currentTournament) {
    message.textContent = "Tournament information is missing.";
    return;
  }

  const t = currentTournament.data;

  if (!t.sheetUrl) {
    message.textContent = "Google Sheet is not configured for this tournament.";
    return;
  }

  if (
    !APPS_SCRIPT_URL.startsWith("https://script.google.com/macros/s/") ||
    APPS_SCRIPT_URL.includes("PASTE_YOUR")
  ) {
    message.textContent = "Registration submission endpoint is not configured yet.";
    return;
  }

  if (!t.qrUrl) {
    message.textContent = "Payment QR has not been added by the organizer.";
    return;
  }

  const values = new FormData(form);

  const payload = {
    tournamentId: currentTournament.id,
    tournamentName: t.name || "",
    sheetUrl: t.sheetUrl,
    entryFee: t.entryFee ?? t.entry ?? "",
    name: String(values.get("name") || "").trim(),
    email: String(values.get("email") || "").trim(),
    mobile: String(values.get("mobile") || "").trim(),
    teamName: String(values.get("teamName") || "").trim(),
    iglName: String(values.get("iglName") || "").trim(),
    iglUid: String(values.get("iglUid") || "").trim(),
    transactionId: String(values.get("transactionId") || "").trim()
  };

  if (Object.values(payload).some(value => !String(value).trim())) {
    message.textContent = "Please complete all registration fields.";
    return;
  }

  if (!/^[0-9]{10}$/.test(payload.mobile)) {
    message.textContent = "Enter a valid 10-digit mobile number.";
    return;
  }

  submitting = true;
  submitBtn.disabled = true;
  submitBtn.textContent = "SUBMITTING...";
  message.textContent = "Submitting your registration...";

  try {
    const body = new URLSearchParams(payload);

    // no-cors is used because Apps Script web apps do not provide
    // a dependable cross-origin JSON response for browser fetch.
    await fetch(APPS_SCRIPT_URL, {
      method: "POST",
      mode: "no-cors",
      body
    });

    message.textContent =
      "Submission sent. Please wait for the organizer to verify your payment.";

    form.reset();

  } catch (error) {
    console.error("Registration submission error:", error);
    message.textContent =
      "Could not send registration. Please try again.";

  } finally {
    submitting = false;
    submitBtn.disabled = false;
    submitBtn.textContent = "SUBMIT REGISTRATION";
  }
});

console.log("GT Registration Popup Connected");
