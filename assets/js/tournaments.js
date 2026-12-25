
import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";

import {
  getDatabase,
  ref,
  onValue
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

// Existing GT ESPORTS INDIA Firebase
const firebaseConfig = {
  apiKey: "AIzaSyAxxvbQlbvqtedhoicrijzAlljIjKeejWw",
  authDomain: "grind-treager.firebaseapp.com",
  databaseURL: "https://grind-treager-default-rtdb.firebaseio.com",
  projectId: "grind-treager",
  storageBucket: "grind-treager.firebasestorage.app",
  messagingSenderId: "236334920342",
  appId: "1:236334920342:web:5ae959f81b41541f5608b7"
};

const app = getApps().length
  ? getApp()
  : initializeApp(firebaseConfig);

const db = getDatabase(app);
const tournamentRef = ref(db, "tournaments");

const container = document.getElementById("tournamentGrid");
const searchInput = document.getElementById("searchInput");
const gameFilter = document.getElementById("gameFilter");
const emptyState = document.getElementById("emptyState");

let tournaments = [];
let activeFilter = "all";

function getStatus(t) {
  const status = String(t.status || "upcoming").toLowerCase();

  if (status === "live" || status === "ongoing") return "live";
  if (status === "completed" || status === "ended") return "completed";

  return "upcoming";
}

function safe(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function renderCard(t) {
  const status = getStatus(t);

  const statusText = {
    upcoming: "UPCOMING",
    live: "LIVE",
    completed: "COMPLETED"
  }[status];

  const banner = t.banner || "";
  const prize = t.prize || "TBA";
  const entry = t.entryFee ?? t.entry ?? "TBA";
  const slots = t.slots || "TBA";
  const date = t.date || "TBA";
  const game = t.game || "FREE FIRE MAX";
  const format = t.format || "Squad";

  return `
    <article class="tournament-card">

      <div class="card-banner">
        ${
          banner
            ? `<img src="${safe(banner)}" alt="${safe(t.name)}"
                 onerror="this.style.display='none'">`
            : `<div class="banner-placeholder">GT</div>`
        }

        <span class="status-badge status-${status}">
          ${statusText}
        </span>
      </div>

      <div class="card-body">

        <span class="game-name">${safe(game)}</span>

        <h3>${safe(t.name || "GT TOURNAMENT")}</h3>

        <p class="card-description">
          ${safe(t.description || "Compete and become a champion.")}
        </p>

        <div class="card-details">

          <div>
            <span class="detail-label">PRIZE POOL</span>
            <span class="detail-value prize-value">${safe(prize)}</span>
          </div>

          <div>
            <span class="detail-label">ENTRY FEE</span>
            <span class="detail-value">${safe(entry)}</span>
          </div>

          <div>
            <span class="detail-label">TOTAL SLOTS</span>
            <span class="detail-value">${safe(slots)}</span>
          </div>

          <div>
            <span class="detail-label">FORMAT</span>
            <span class="detail-value">${safe(format)}</span>
          </div>

        </div>

        <div class="card-footer">
          <span class="card-date">${safe(date)}</span>

          <button class="details-btn" data-id="${safe(t.id)}">
            VIEW DETAILS
          </button>
        </div>

      </div>
    </article>
  `;
}

function updateStats() {
  document.getElementById("totalTournaments").textContent =
    tournaments.length;

  document.getElementById("upcomingTournaments").textContent =
    tournaments.filter(t => getStatus(t) === "upcoming").length;

  document.getElementById("liveTournaments").textContent =
    tournaments.filter(t => getStatus(t) === "live").length;

  document.getElementById("completedTournaments").textContent =
    tournaments.filter(t => getStatus(t) === "completed").length;
}

function renderTournaments() {
  const search = searchInput.value.trim().toLowerCase();
  const game = gameFilter.value.toLowerCase();

  const filtered = tournaments.filter(t => {
    const matchesStatus =
      activeFilter === "all" || getStatus(t) === activeFilter;

    const matchesSearch =
      String(t.name || "").toLowerCase().includes(search) ||
      String(t.description || "").toLowerCase().includes(search);

    const matchesGame =
      game === "all" ||
      String(t.game || "").toLowerCase().includes(game);

    return matchesStatus && matchesSearch && matchesGame;
  });

  document.getElementById("eventCount").textContent =
    `${filtered.length} EVENTS`;

  container.innerHTML = filtered.map(renderCard).join("");

  emptyState.hidden = filtered.length > 0;
}

// Filter buttons
document.querySelectorAll(".filter-btn").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelector(".filter-btn.active")
      ?.classList.remove("active");

    button.classList.add("active");
    activeFilter = button.dataset.filter;

    renderTournaments();
  });
});

// Search and game filter
searchInput.addEventListener("input", renderTournaments);
gameFilter.addEventListener("change", renderTournaments);

// Tournament details
container.addEventListener("click", event => {
  const button = event.target.closest(".details-btn");
  if (!button) return;

  const id = button.dataset.id;

  window.location.href =
    `details.html?id=${encodeURIComponent(id)}`;
});

// Firebase realtime listener
onValue(tournamentRef, snapshot => {
  tournaments = [];

  snapshot.forEach(child => {
    const t = child.val();

    if (t && t.name && t.enabled !== false) {
      tournaments.push({
        ...t,
        id: child.key
      });
    }
  });

  document.getElementById("loadingState")?.remove();

  updateStats();
  renderTournaments();

}, error => {
  console.error("Tournament Firebase Error:", error);

  document.getElementById("loadingState")?.remove();

  container.innerHTML = `
    <div class="loading-state">
      <p>UNABLE TO LOAD TOURNAMENTS</p>
      <p>${safe(error.message)}</p>
    </div>
  `;
});

console.log("GT Tournament System Connected");
