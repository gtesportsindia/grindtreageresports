
import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";

import {
  getDatabase,
  ref,
  get
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

// =====================================
// FIREBASE CONFIGURATION
// =====================================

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

// =====================================
// HELPER FUNCTIONS
// =====================================

function safe(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[c]);
}

function hideLoading() {
  const loader = $("pageLoading");
  if (!loader) return;

  loader.classList.add("hide");
  setTimeout(() => loader.remove(), 350);
}

function formatDate(value) {
  if (!value) return "Date to be announced";

  const raw = String(value).trim();

  const date = /^\d{4}-\d{2}-\d{2}$/.test(raw)
    ? new Date(raw + "T00:00:00")
    : new Date(raw);

  if (Number.isNaN(date.getTime())) return raw;

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric"
  });
}

function showError(message) {
  if ($("tournamentName")) {
    $("tournamentName").textContent = "TOURNAMENT NOT FOUND";
  }

  if ($("description")) {
    $("description").textContent = message;
  }

  hideLoading();
}

// =====================================
// GENERIC ARRAY RENDERER
// =====================================

function renderArray(id, data, type) {
  const element = $(id);

  if (!element) return;

  if (!Array.isArray(data) || data.length === 0) {
    element.innerHTML =
      '<p class="section-placeholder">Information will be announced.</p>';
    return;
  }

  element.innerHTML = data.map(item => {

    if (typeof item === "string") {
      return `<div class="${type}-item">${safe(item)}</div>`;
    }

    const name = item.name || item.title || item.team || "Details";
    const description =
      item.description || item.date || item.position || "";

    if (type === "sponsor") {

      const logo =
        item.image || item.logo || item.logoUrl || "";

      return `
        <div class="sponsor-item">

          <div class="sponsor-logo-box">

            ${
              logo
                ? `
                  <img
                    src="${safe(logo)}"
                    alt="${safe(name)} Logo"
                    loading="lazy"
                    onerror="this.style.display='none'"
                  >
                `
                : `
                  <i class="fa-solid fa-handshake"></i>
                `
            }

          </div>

          <div class="sponsor-info">
            <strong>${safe(name)}</strong>

            ${
              description
                ? `<span>${safe(description)}</span>`
                : ""
            }
          </div>

        </div>
      `;
    }

    return `
      <div class="${type}-item">
        <strong>${safe(name)}</strong>
        <span>${safe(description)}</span>
      </div>
    `;

  }).join("");
}

// =====================================
// ROADMAP TIMELINE RENDERER
// =====================================

function renderRoadmap(data) {
  const element = $("roadmapList");

  if (!element) return;

  if (!Array.isArray(data) || data.length === 0) {
    element.innerHTML =
      '<p class="section-placeholder">Tournament schedule will be announced.</p>';
    return;
  }

  element.innerHTML = `
    <div class="roadmap-timeline">

      ${data.map((item, index) => {

        if (typeof item === "string") {
          item = { name: item };
        }

        const name =
          item.name || item.title || `Stage ${index + 1}`;

        const date = formatDate(item.date);
        const description = item.description || "";

        return `
          <div class="roadmap-item">

            <div class="roadmap-marker">
              <i class="fa-solid fa-check"></i>
            </div>

            <div class="roadmap-card">

              <strong class="roadmap-stage-name">
                ${safe(name)}
              </strong>

              <div class="roadmap-date">
                <i class="fa-regular fa-calendar"></i>
                ${safe(date)}
              </div>

              ${
                description
                  ? `<p class="roadmap-description">${safe(description)}</p>`
                  : ""
              }

            </div>

          </div>
        `;

      }).join("")}

    </div>
  `;
}

// =====================================
// FINALISTS - PREMIUM LEADERBOARD
// =====================================

function renderFinalists(data) {
  const element = $("finalistsList");

  if (!element) return;

  if (!Array.isArray(data) || data.length === 0) {
    element.innerHTML =
      '<p class="section-placeholder">Finalists will be announced.</p>';
    return;
  }

  const teams = data.map((item, index) => {

    if (typeof item === "string") {
      return {
        name: item,
        rank: index + 1
      };
    }

    const rawRank =
      item.rank ?? item.position ?? index + 1;

    const parsedRank = Number(
      String(rawRank).replace("#", "").trim()
    );

    return {
      name: item.name || item.team || "Team",

      rank:
        Number.isFinite(parsedRank) && parsedRank > 0
          ? parsedRank
          : index + 1
    };

  }).sort((a, b) => a.rank - b.rank);

  function createCard(team) {

    const isWinner = team.rank === 1;

    return `
      <div class="finalist-card ${isWinner ? "winner-card" : ""}">

        <div class="finalist-rank">
          #${safe(team.rank)}
        </div>

        <div class="finalist-team-info">

          <strong>${safe(team.name)}</strong>

          <span>
            ${isWinner ? "TOURNAMENT CHAMPION" : "FINALIST"}
          </span>

        </div>

        <div class="finalist-medal">
          <i class="fa-solid ${isWinner ? "fa-trophy" : "fa-medal"}"></i>
        </div>

      </div>
    `;
  }

  const cards = teams.map(createCard).join("");

  element.innerHTML = `
    <div class="finalists-viewport">

      <div class="finalists-track">

        <div class="finalists-group">
          ${cards}
        </div>

        <div class="finalists-group" aria-hidden="true">
          ${cards}
        </div>

        <div class="finalists-group" aria-hidden="true">
          ${cards}
        </div>

      </div>

    </div>
  `;
}

// =====================================
// PRIZE DISTRIBUTION
// =====================================

function renderPrizes(t) {
  const prizeBox = $("prizeDistribution");

  if (!prizeBox) return;

  const prizes = t.prizeDistribution;

  if (!Array.isArray(prizes) || prizes.length === 0) {
    prizeBox.innerHTML =
      '<p class="section-placeholder">Prize distribution will be announced.</p>';
    return;
  }

  prizeBox.innerHTML = prizes.map((item, index) => {

    const position = item.position ||
      `${index + 1}${["st", "nd", "rd"][index] || "th"} Place`;

    return `
      <div class="prize-row">

        <span>${safe(position)}</span>

        <strong>
          ${safe(item.amount || item.prize || "TBA")}
        </strong>

      </div>
    `;

  }).join("");
}


// =====================================
// TOURNAMENT RESULTS POINT TABLE
// =====================================

let currentResultTournamentId = null;

let resultTournamentStructure = {
  rounds: {},
  groups: {}
};

// =====================================
// AUTO SCROLL VARIABLES
// =====================================

let resultScrollFrame = null;
let resultScrollPaused = false;
let resultScrollPosition = 0;
let resultScrollLastTime = 0;
let resultScrollMax = 0;
let resultScrollPauseTimer = null;

// =====================================
// STOP AUTO SCROLL
// =====================================

function stopResultAutoScroll() {

  if (resultScrollFrame !== null) {
    cancelAnimationFrame(resultScrollFrame);
    resultScrollFrame = null;
  }

  if (resultScrollPauseTimer !== null) {
    clearTimeout(resultScrollPauseTimer);
    resultScrollPauseTimer = null;
  }

  resultScrollLastTime = 0;
  resultScrollPaused = false;
}

// =====================================
// START AUTO SCROLL
// Bottom to Top Infinite Loop
// =====================================


function startResultAutoScroll() {

  const container = $("resultTableScroll");

  if (!container) return;

  stopResultAutoScroll();

  resultScrollMax =
    container.scrollHeight - container.clientHeight;

  if (resultScrollMax <= 5) {
    container.scrollTop = 0;
    return;
  }

  // Start at the bottom
  resultScrollPosition = resultScrollMax;
  container.scrollTop = resultScrollMax;

  resultScrollPaused = false;
  resultScrollLastTime = 0;

  function animate(time) {

    if (!container.isConnected) {
      stopResultAutoScroll();
      return;
    }

    if (!resultScrollLastTime) {
      resultScrollLastTime = time;
    }

    const delta = Math.min(
      (time - resultScrollLastTime) / 1000,
      0.05
    );

    resultScrollLastTime = time;

    if (!resultScrollPaused) {

      // Move UP from bottom towards top
      resultScrollPosition += delta * 18;

      if (resultScrollPosition >= resultScrollMax) {
  resultScrollPosition = 0;
}

      container.scrollTop = resultScrollPosition;
    }

    resultScrollFrame = requestAnimationFrame(animate);
  }

  resultScrollFrame = requestAnimationFrame(animate);

  container.ontouchstart = () => {
    resultScrollPaused = true;
  };

  container.ontouchend = () => {
    resultScrollPaused = false;
    resultScrollLastTime = 0;
  };

  container.ontouchcancel = () => {
    resultScrollPaused = false;
    resultScrollLastTime = 0;
  };

  container.onmouseenter = () => {
    resultScrollPaused = true;
  };

  container.onmouseleave = () => {
    resultScrollPaused = false;
    resultScrollLastTime = 0;
  };
}



// =====================================
// RESULTS HELPERS
// =====================================

function resultName(item) {
  if (typeof item === "string") return item;

  return item?.name || item?.title || "";
}

function resultEmpty(message) {

  stopResultAutoScroll();

  const tbody = $("resultPointTableBody");

  if (!tbody) return;

  tbody.innerHTML = `
    <tr>
      <td colspan="6" class="result-empty">
        ${safe(message)}
      </td>
    </tr>
  `;
}

function resultMessage(message, type = "") {
  const element = $("resultMessage");

  if (!element) return;

  element.textContent = message;
  element.className = "result-message " + type;
}

function addResultOption(select, value, label) {
  const option = document.createElement("option");

  option.value = value;
  option.textContent = label;

  select.appendChild(option);
}

// =====================================
// RESET RESULTS DROPDOWNS
// =====================================

function resetResultGroups() {

  const groupSelect = $("resultGroupSelect");

  if (!groupSelect) return;

  groupSelect.innerHTML =
    '<option value="">Select Group</option>';

  groupSelect.disabled = true;
}

function resetResultTable(
  message = "Select a round and group to view the point table."
) {

  resultEmpty(message);

  const info = $("resultTableInfo");

  if (info) {
    info.textContent = "Select Round and Group.";
  }
}

// =====================================
// LOAD TOURNAMENT ROUNDS
// =====================================

async function loadResultRounds(tournamentId) {

  const roundSelect = $("resultRoundSelect");
  const groupSelect = $("resultGroupSelect");

  if (!roundSelect || !groupSelect) return;

  currentResultTournamentId = tournamentId;

  stopResultAutoScroll();

  roundSelect.disabled = true;
  roundSelect.innerHTML =
    '<option value="">Loading rounds...</option>';

  groupSelect.innerHTML =
    '<option value="">Select Group</option>';

  groupSelect.disabled = true;

  resultTournamentStructure = {
    rounds: {},
    groups: {}
  };

  resultEmpty("Loading tournament results...");
  resultMessage("");

  try {

    const snapshot = await get(
      ref(db, `tournamentStructures/${tournamentId}`)
    );

    if (currentResultTournamentId !== tournamentId) return;

    const data = snapshot.exists()
      ? snapshot.val()
      : {};

    resultTournamentStructure = {
      rounds: data.rounds || {},
      groups: data.groups || {}
    };

    roundSelect.innerHTML =
      '<option value="">Select Round</option>';

    const rounds = Object.entries(
      resultTournamentStructure.rounds
    );

    rounds.forEach(([key, round]) => {

      const name = resultName(round);

      if (name) {
        addResultOption(roundSelect, key, name);
      }

    });

    roundSelect.disabled = false;

    if (roundSelect.options.length === 1) {

      resultEmpty("No rounds available for this tournament.");

      if ($("resultTableInfo")) {
        $("resultTableInfo").textContent =
          "No rounds created yet.";
      }

    } else {

      resetResultTable();

    }

    resultMessage("");

  } catch (error) {

    console.error("Results loading error:", error);

    roundSelect.disabled = false;

    roundSelect.innerHTML =
      '<option value="">Unable to load rounds</option>';

    resetResultGroups();

    resultEmpty("Unable to load tournament structure.");

    if ($("resultTableInfo")) {
      $("resultTableInfo").textContent =
        "Could not load tournament rounds.";
    }

    resultMessage(
      error.message || "Firebase permission denied.",
      "error"
    );

  }
}

// =====================================
// LOAD GROUPS FOR SELECTED ROUND
// =====================================

function loadResultGroups() {

  const roundSelect = $("resultRoundSelect");
  const groupSelect = $("resultGroupSelect");

  if (!roundSelect || !groupSelect) return;

  const roundKey = roundSelect.value;

  resetResultGroups();

  if (!roundKey) {

    resetResultTable("Select a round first.");
    return;

  }

  const groups =
    resultTournamentStructure.groups[roundKey] || {};

  const groupEntries = Object.entries(groups);

  groupEntries.forEach(([key, group]) => {

    const name = resultName(group);

    if (name) {
      addResultOption(groupSelect, key, name);
    }

  });

  groupSelect.disabled = groupSelect.options.length === 1;

  if (groupSelect.options.length === 1) {

    resetResultTable("No groups available in this round.");

    if ($("resultTableInfo")) {
      $("resultTableInfo").textContent =
        "No groups created.";
    }

  } else {

    resetResultTable("Select a group to view the point table.");

    if ($("resultTableInfo")) {
      $("resultTableInfo").textContent =
        resultName(resultTournamentStructure.rounds[roundKey]);
    }

  }

  resultMessage("");

}

// =====================================
// LOAD SELECTED GROUP POINT TABLE
// =====================================

async function loadResultPointTable() {

  const roundSelect = $("resultRoundSelect");
  const groupSelect = $("resultGroupSelect");

  if (!roundSelect || !groupSelect) return;

  const tournamentId = currentResultTournamentId;
  const roundKey = roundSelect.value;
  const groupKey = groupSelect.value;

  if (!tournamentId || !roundKey || !groupKey) return;

  const selectedRound = roundKey;
  const selectedGroup = groupKey;

  try {

    resultEmpty("Loading point table...");

    if ($("resultTableInfo")) {
      $("resultTableInfo").textContent =
        "Fetching scoreboard...";
    }

    resultMessage("");

    const path =
      `tournamentPointTables/${tournamentId}/${roundKey}/${groupKey}`;

    const snapshot = await get(ref(db, path));

    if (
      currentResultTournamentId !== tournamentId ||
      $("resultRoundSelect")?.value !== selectedRound ||
      $("resultGroupSelect")?.value !== selectedGroup
    ) {
      return;
    }

    if (!snapshot.exists()) {

      resultEmpty("Point table has not been published yet.");

      if ($("resultTableInfo")) {
        $("resultTableInfo").textContent =
          "Results not published.";
      }

      resultMessage("");
      return;

    }

    const data = snapshot.val();

    const rows = Array.isArray(data.rows)
      ? data.rows
      : Object.values(data.rows || {});

    if (!rows.length) {

      resultEmpty("No team results available.");

      if ($("resultTableInfo")) {
        $("resultTableInfo").textContent =
          "No results available.";
      }

      return;

    }

    renderResultPointTable(rows);

    const roundName = resultName(
      resultTournamentStructure.rounds[roundKey]
    );

    const groupName = resultName(
      resultTournamentStructure.groups[roundKey]?.[groupKey]
    );

    if ($("resultTableInfo")) {
      $("resultTableInfo").textContent =
        `${roundName} • ${groupName}`;
    }

    resultMessage("");

  } catch (error) {

    console.error("Point table error:", error);

    resultEmpty("Unable to load point table.");

    resultMessage(
      error.message || "Unable to load point table.",
      "error"
    );

  }

}

// =====================================
// RENDER RESULTS POINT TABLE
// AUTO SORT + AUTO SCROLL
// =====================================

function renderResultPointTable(rows) {

  const tbody = $("resultPointTableBody");

  if (!tbody) return;

  // Stop previous group's animation
  stopResultAutoScroll();

  // Calculate points and sort teams automatically
  const sortedRows = rows.map((team, index) => {

    const booyah = Number(team.booyah) || 0;
    const kills = Number(team.kills) || 0;
    const placement = Number(team.placement) || 0;

    return {
      ...team,
      originalIndex: index,
      booyah,
      kills,
      placement,
      total: kills + placement
    };

  }).sort((a, b) => {

    // First priority: Total points
    if (b.total !== a.total) {
      return b.total - a.total;
    }

    // Second priority: Kills
    if (b.kills !== a.kills) {
      return b.kills - a.kills;
    }

    // Third priority: Booyah
    if (b.booyah !== a.booyah) {
      return b.booyah - a.booyah;
    }

    // Keep original order if everything is equal
    return a.originalIndex - b.originalIndex;

  });

  tbody.innerHTML = "";

  sortedRows.forEach((team, index) => {

    const tr = document.createElement("tr");

    const values = [
      index + 1,
      team.teamName || "Team",
      team.booyah,
      team.kills,
      team.placement,
      team.total
    ];

    values.forEach((value, cellIndex) => {

      const td = document.createElement("td");

      td.textContent = value;

      if (cellIndex === 0) {
        td.className = "result-rank";
      }

      if (cellIndex === 5) {
        td.className = "result-total";
      }

      tr.appendChild(td);

    });

    tbody.appendChild(tr);

  });

  // Start scrolling only after browser calculates table height
  requestAnimationFrame(() => {
    startResultAutoScroll();
  });

}


// =====================================
// RESULTS DROPDOWN EVENTS
// =====================================

if ($("resultRoundSelect")) {

  $("resultRoundSelect").addEventListener("change", () => {

    stopResultAutoScroll();

    loadResultGroups();

    resultMessage("");

  });

}

if ($("resultGroupSelect")) {

  $("resultGroupSelect").addEventListener("change", () => {

    stopResultAutoScroll();

    loadResultPointTable();

  });

}


// =====================================
// RENDER TOURNAMENT
// =====================================

function renderTournament(id, t) {

  document.title =
    `${t.name || "Tournament"} | GT ESPORTS INDIA`;

  $("tournamentName").textContent =
    t.name || "GT TOURNAMENT";

  $("gameBadge").textContent =
    t.game || "FREE FIRE MAX";

  const status = String(t.status || "upcoming")
    .trim()
    .toLowerCase();

  $("statusBadge").textContent =
    status.toUpperCase();

  $("heroPrize").textContent =
    t.prize || "TBA";

  $("totalPrize").textContent =
    t.prize || "TBA";

  $("heroDate").textContent =
    formatDate(t.date);

  $("description").textContent =
    t.description || "Tournament details will be announced soon.";

  // =====================================
  // HERO BANNER
  // =====================================

  if (t.banner) {
    $("hero").style.backgroundImage =
      `url("${String(t.banner).replace(/["\\]/g, "")}")`;
  }

  // =====================================
  // PRESENTER INFORMATION
  // =====================================

  $("presentedBy").textContent =
    t.presentedBy || "GT ESPORTS INDIA";

  $("productionBy").textContent =
    t.productionBy || "GT ESPORTS INDIA";

  // =====================================
  // EVENT DETAILS
  // =====================================

  const entry = t.entryFee ?? t.entry ?? "TBA";
  const format = t.format || "Squad";
  const slots = t.slots || "TBA";
  const region = t.region || "India";

  $("rulesGame").textContent =
    t.game || "TBA";

  $("rulesFormat").textContent = format;
  $("rulesSlots").textContent = slots;
  $("rulesEntry").textContent = entry;
  $("rulesRegion").textContent = region;

  $("sideFormat").textContent = format;
  $("sideRegion").textContent = region;
  $("sideSlots").textContent = slots;
  $("sideEntry").textContent = entry;
  $("sideDate").textContent = formatDate(t.date);

  // =====================================
  // REGISTRATION BUTTON
  // =====================================

  window.GT_CURRENT_TOURNAMENT = {
    id,
    data: t
  };

  const registerBtn = $("registerBtn");

  if (registerBtn) {

    if (status === "upcoming") {

      registerBtn.href = "#registrationModal";
      registerBtn.style.display = "flex";

    } else {

      registerBtn.style.display = "none";
      registerBtn.removeAttribute("href");

    }

  }

  // =====================================
  // DETAILED SECTIONS
  // =====================================

  $("rulesText").textContent =
    t.rules || "Tournament rules will be announced by the organizer.";

  renderPrizes(t);

  renderArray("sponsorList", t.sponsors, "sponsor");

  renderRoadmap(t.roadmap);

  // Automatically load results for THIS opened tournament.
  loadResultRounds(id);

  renderFinalists(t.finalists);

  hideLoading();

}


// =====================================
// LOAD SELECTED TOURNAMENT
// =====================================

const params = new URLSearchParams(window.location.search);
const tournamentId = params.get("id");

if (!tournamentId) {

  showError("Tournament ID is missing from the URL.");

} else {

  get(ref(db, "tournaments/" + tournamentId))

    .then(snapshot => {

      if (!snapshot.exists()) {

        showError("This tournament could not be found.");

        return;

      }

      const tournament = snapshot.val();

      renderTournament(tournamentId, tournament);

    })

    .catch(error => {

      console.error("Tournament details error:", error);

      showError(
        "Unable to load tournament. Please check your connection."
      );

    });

}


// =====================================
// TOURNAMENT TAB SWIPE NAVIGATION
// =====================================

const tabs = [
  ...document.querySelectorAll(".tab")
];

const sections = [
  ...document.querySelectorAll(
    ".main-content .content-section"
  )
];

let currentTabIndex = 0;

function showTournamentTab(index) {

  if (index < 0 || index >= tabs.length) return;

  const nextSectionId =
    tabs[index].getAttribute("href").slice(1);

  const nextSection =
    document.getElementById(nextSectionId);

  if (!nextSection) return;

  const direction =
    index > currentTabIndex
      ? "slide-next"
      : "slide-prev";

  sections.forEach(section => {

    section.classList.remove(
      "active",
      "slide-next",
      "slide-prev"
    );

  });

  nextSection.classList.add("active", direction);

  tabs.forEach((tab, i) => {

    tab.classList.toggle(
      "active",
      i === index
    );

  });

  currentTabIndex = index;

  tabs[index].scrollIntoView({
    behavior: "smooth",
    block: "nearest",
    inline: "center"
  });

}


// =====================================
// TAB CLICK
// =====================================

tabs.forEach((tab, index) => {

  tab.addEventListener("click", event => {

    event.preventDefault();

    showTournamentTab(index);

  });

});


// =====================================
// INITIAL TAB
// =====================================

showTournamentTab(0);

console.log("GT ESPORTS Tournament Details Connected");
