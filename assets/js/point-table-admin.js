
import { initializeApp, getApps, getApp } from
  "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";

import {
  getDatabase,
  ref,
  get,
  set
} from
  "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";


/* =========================================
   FIREBASE CONFIGURATION
========================================= */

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


/* =========================================
   GLOBAL VARIABLES
========================================= */

const $ = id => document.getElementById(id);

let tournaments = {};

let currentScrimKey = null;
let currentTournamentPath = null;
let currentStructure = {
  rounds: {},
  groups: {}
};


/* =========================================
   MESSAGE SYSTEM
========================================= */

function showMessage(id, text, type = "") {
  const element = $(id);
  if (!element) return;

  element.textContent = text;
  element.className = "message " + type;
}


/* =========================================
   TOURNAMENT HELPERS
========================================= */

function isEnabled(tournament) {
  return tournament && tournament.enabled === true;
}

function getTournamentName(tournament) {
  return (
    tournament.name ||
    tournament.tournamentName ||
    tournament.title ||
    "Untitled Tournament"
  );
}

function makeKey(value) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function addOption(select, value, label) {
  const option = document.createElement("option");
  option.value = value;
  option.textContent = label;
  select.appendChild(option);
}


/* =========================================
   LOAD TOURNAMENTS FROM FIREBASE
========================================= */

async function loadPublishedTournaments() {
  const select = $("tournamentSelect");
  const structureSelect = $("structureTournamentSelect");

  select.innerHTML = '<option value="">Loading tournaments...</option>';
  structureSelect.innerHTML = '<option value="">Loading tournaments...</option>';

  try {
    const snapshot = await get(ref(db, "tournaments"));

    tournaments = snapshot.exists() ? snapshot.val() : {};

    select.innerHTML = '<option value="">Select Tournament</option>';
    structureSelect.innerHTML = '<option value="">Select Tournament</option>';

    let count = 0;

    Object.entries(tournaments).forEach(([id, tournament]) => {
      if (!isEnabled(tournament)) return;

      const name = getTournamentName(tournament);

      addOption(select, id, name);
      addOption(structureSelect, id, name);

      count++;
    });

    if (count === 0) {
      select.innerHTML = '<option value="">No enabled tournaments found</option>';
      structureSelect.innerHTML = '<option value="">No enabled tournaments found</option>';

      showMessage(
        "tournamentMessage",
        "No enabled tournaments found.",
        "error"
      );

      return;
    }

    showMessage(
      "tournamentMessage",
      `${count} tournaments loaded successfully.`,
      "success"
    );

  } catch (error) {
    console.error(error);

    select.innerHTML = '<option value="">Failed to load tournaments</option>';
    structureSelect.innerHTML = '<option value="">Failed to load tournaments</option>';

    showMessage(
      "tournamentMessage",
      "Firebase Error: " + error.message,
      "error"
    );
  }
}


/* =========================================
   LOAD TOURNAMENT STRUCTURE
   Firebase:
   tournamentStructures/{tournamentId}
========================================= */

async function loadTournamentStructure(tournamentId) {
  currentStructure = {
    rounds: {},
    groups: {}
  };

  if (!tournamentId) {
    updateRoundDropdown();
    updateGroupDropdown();

    $("tournamentStructureList").innerHTML =
      '<div class="structure-empty">Select a tournament to view its structure.</div>';

    return;
  }

  try {
    const snapshot = await get(
      ref(db, `tournamentStructures/${tournamentId}`)
    );

    if (snapshot.exists()) {
      const data = snapshot.val();

      currentStructure = {
        rounds: data.rounds || {},
        groups: data.groups || {}
      };
    }

    updateRoundDropdown();
    updateGroupDropdown();
    renderTournamentStructure();

  } catch (error) {
    console.error(error);

    showMessage(
      "structureMessage",
      "Unable to load structure: " + error.message,
      "error"
    );
  }
}


/* =========================================
   UPDATE ROUND DROPDOWNS
========================================= */

function updateRoundDropdown() {
  const structureRound = $("structureRoundSelect");
  const tournamentRound = $("roundSelect");

  structureRound.innerHTML = '<option value="">Select Round</option>';
  tournamentRound.innerHTML = '<option value="">Select Round</option>';

  Object.entries(currentStructure.rounds).forEach(([key, round]) => {
    const name = typeof round === "string" ? round : round.name;

    if (!name) return;

    addOption(structureRound, key, name);
    addOption(tournamentRound, key, name);
  });
}


/* =========================================
   UPDATE GROUP DROPDOWN
========================================= */

function updateGroupDropdown() {
  const select = $("groupSelect");
  const roundKey = $("roundSelect").value;

  select.innerHTML = '<option value="">Select Group</option>';

  if (!roundKey) return;

  const groups = currentStructure.groups[roundKey] || {};

  Object.entries(groups).forEach(([key, group]) => {
    const name = typeof group === "string" ? group : group.name;

    if (!name) return;

    addOption(select, key, name);
  });
}


/* =========================================
   RENDER STRUCTURE TREE
========================================= */

function renderTournamentStructure() {
  const container = $("tournamentStructureList");

  container.innerHTML = "";

  const rounds = Object.entries(currentStructure.rounds);

  if (rounds.length === 0) {
    container.innerHTML =
      '<div class="structure-empty">No rounds created yet. Create your first round above.</div>';
    return;
  }

  rounds.forEach(([roundKey, round]) => {
    const roundName = typeof round === "string" ? round : round.name;

    const roundBox = document.createElement("div");
    roundBox.className = "structure-round";

    const title = document.createElement("div");
    title.className = "structure-round-title";
    title.textContent = roundName;

    const groupsBox = document.createElement("div");
    groupsBox.className = "structure-groups";

    const groups = currentStructure.groups[roundKey] || {};
    const groupEntries = Object.entries(groups);

    if (groupEntries.length === 0) {
      const empty = document.createElement("span");
      empty.className = "structure-empty";
      empty.textContent = "No groups created";
      groupsBox.appendChild(empty);
    } else {
      groupEntries.forEach(([groupKey, group]) => {
        const groupName = typeof group === "string" ? group : group.name;

        const groupTag = document.createElement("span");
        groupTag.className = "structure-group";
        groupTag.textContent = groupName;

        groupsBox.appendChild(groupTag);
      });
    }

    roundBox.appendChild(title);
    roundBox.appendChild(groupsBox);

    container.appendChild(roundBox);
  });
}


/* =========================================
   CREATE NEW ROUND
========================================= */

async function createRound() {
  const tournamentId = $("structureTournamentSelect").value;
  const roundName = $("newRoundName").value.trim();

  if (!tournamentId) {
    showMessage("structureMessage", "Select a tournament first.", "error");
    return;
  }

  if (!roundName) {
    showMessage("structureMessage", "Enter round name.", "error");
    return;
  }

  if (!isEnabled(tournaments[tournamentId])) {
    showMessage("structureMessage", "Tournament is not enabled.", "error");
    return;
  }

  const roundKey = makeKey(roundName);

  if (!roundKey) {
    showMessage("structureMessage", "Invalid round name.", "error");
    return;
  }

  if (currentStructure.rounds[roundKey]) {
    showMessage("structureMessage", "This round already exists.", "error");
    return;
  }

  const button = $("createRoundBtn");

  button.disabled = true;
  button.textContent = "Creating...";

  try {
    await set(
      ref(db, `tournamentStructures/${tournamentId}/rounds/${roundKey}`),
      {
        name: roundName,
        createdAt: new Date().toISOString()
      }
    );

    $("newRoundName").value = "";

    await loadTournamentStructure(tournamentId);

    showMessage(
      "structureMessage",
      `${roundName} created successfully.`,
      "success"
    );

  } catch (error) {
    console.error(error);

    showMessage(
      "structureMessage",
      "Firebase Error: " + error.message,
      "error"
    );

  } finally {
    button.disabled = false;
    button.textContent = "Create Round";
  }
}


/* =========================================
   CREATE NEW GROUP
========================================= */

async function createGroup() {
  const tournamentId = $("structureTournamentSelect").value;
  const roundKey = $("structureRoundSelect").value;
  const groupName = $("newGroupName").value.trim();

  if (!tournamentId) {
    showMessage("structureMessage", "Select a tournament first.", "error");
    return;
  }

  if (!roundKey) {
    showMessage("structureMessage", "Select a round first.", "error");
    return;
  }

  if (!groupName) {
    showMessage("structureMessage", "Enter group name.", "error");
    return;
  }

  if (!isEnabled(tournaments[tournamentId])) {
    showMessage("structureMessage", "Tournament is not enabled.", "error");
    return;
  }

  const groupKey = makeKey(groupName);

  if (!groupKey) {
    showMessage("structureMessage", "Invalid group name.", "error");
    return;
  }

  const existingGroups = currentStructure.groups[roundKey] || {};

  if (existingGroups[groupKey]) {
    showMessage("structureMessage", "This group already exists in this round.", "error");
    return;
  }

  const button = $("createGroupBtn");

  button.disabled = true;
  button.textContent = "Creating...";

  try {
    await set(
      ref(
        db,
        `tournamentStructures/${tournamentId}/groups/${roundKey}/${groupKey}`
      ),
      {
        name: groupName,
        createdAt: new Date().toISOString()
      }
    );

    $("newGroupName").value = "";

    await loadTournamentStructure(tournamentId);

    showMessage(
      "structureMessage",
      `${groupName} created successfully.`,
      "success"
    );

  } catch (error) {
    console.error(error);

    showMessage(
      "structureMessage",
      "Firebase Error: " + error.message,
      "error"
    );

  } finally {
    button.disabled = false;
    button.textContent = "Create Group";
  }
}


/* =========================================
   CREATE 12 TEAM ROWS
========================================= */

function createTeamRows(targetId) {
  const tbody = $(targetId);

  tbody.innerHTML = "";

  for (let i = 1; i <= 12; i++) {
    const tr = document.createElement("tr");

    tr.innerHTML = `
      <td>${i}</td>
      <td>
        <input type="text" class="team-input"
          placeholder="Team Name" maxlength="60">
      </td>
      <td>
        <input type="number" min="0" step="1" value="0">
      </td>
      <td>
        <input type="number" min="0" step="1" value="0">
      </td>
      <td>
        <input type="number" min="0" step="1" value="0">
      </td>
      <td class="total">0</td>
    `;

    const inputs = tr.querySelectorAll("input");
    const killsInput = inputs[2];
    const placementInput = inputs[3];

    function calculateTotal() {
      const kills = Math.max(0, Math.floor(Number(killsInput.value) || 0));
      const placement = Math.max(0, Math.floor(Number(placementInput.value) || 0));

      tr.querySelector(".total").textContent = kills + placement;
    }

    [inputs[1], inputs[2], inputs[3]].forEach(input => {
      input.addEventListener("input", () => {
        if (input.type === "number" && Number(input.value) < 0) {
          input.value = 0;
        }

        if (input.type === "number" && input.value !== "") {
          input.value = Math.floor(Number(input.value));
        }
      });
    });

    killsInput.addEventListener("input", calculateTotal);
    placementInput.addEventListener("input", calculateTotal);

    tbody.appendChild(tr);
  }
}


/* =========================================
   GET TABLE ROWS
========================================= */

function getTableRows(targetId) {
  return [...$(targetId).querySelectorAll("tr")].map((tr, index) => {
    const inputs = tr.querySelectorAll("input");

    const teamName = inputs[0].value.trim();
    const booyah = Math.max(0, Math.floor(Number(inputs[1].value) || 0));
    const kills = Math.max(0, Math.floor(Number(inputs[2].value) || 0));
    const placement = Math.max(0, Math.floor(Number(inputs[3].value) || 0));

    return {
      rank: index + 1,
      teamName,
      booyah,
      kills,
      placement,
      total: kills + placement
    };
  });
}


function validateRows(rows) {
  if (!rows.some(row => row.teamName)) {
    return "Enter at least one team name.";
  }

  return null;
}


/* =========================================
   CREATE NEW SCRIMS TABLE
========================================= */

async function createScrimTable() {
  const date = $("scrimDate").value;
  const time = $("scrimTime").value;

  if (!date || !time) {
    showMessage("scrimMessage", "Please select date and time.", "error");
    return;
  }

  const key = `${date}_${time.replaceAll(":", "-")}`;
  const button = $("createScrimBtn");

  button.disabled = true;
  button.textContent = "Creating...";

  try {
    const tableRef = ref(db, `scrimsPointTables/${key}`);
    const existing = await get(tableRef);

    if (existing.exists()) {
      $("scrimEditor").classList.add("hidden");
      currentScrimKey = null;

      showMessage(
        "scrimMessage",
        "A point table already exists for this date and time.",
        "error"
      );

      return;
    }

    currentScrimKey = key;

    createTeamRows("scrimRows");

    $("scrimTableInfo").textContent = `Date: ${date} | Time: ${time}`;
    $("scrimEditor").classList.remove("hidden");

    showMessage(
      "scrimMessage",
      "New Scrims Point Table created. Enter team details.",
      "success"
    );

    $("scrimEditor").scrollIntoView({
      behavior: "smooth",
      block: "start"
    });

  } catch (error) {
    showMessage("scrimMessage", "Firebase Error: " + error.message, "error");
  } finally {
    button.disabled = false;
    button.textContent = "Create New Point Table";
  }
}


/* =========================================
   SAVE SCRIMS TABLE
========================================= */

async function saveScrimTable() {
  if (!currentScrimKey) {
    showMessage("scrimMessage", "Create a new table first.", "error");
    return;
  }

  const rows = getTableRows("scrimRows");
  const validation = validateRows(rows);

  if (validation) {
    showMessage("scrimMessage", validation, "error");
    return;
  }

  const button = $("saveScrimBtn");

  button.disabled = true;
  button.textContent = "Saving...";

  try {
    await set(
      ref(db, `scrimsPointTables/${currentScrimKey}`),
      {
        date: $("scrimDate").value,
        time: $("scrimTime").value,
        rows,
        updatedAt: new Date().toISOString()
      }
    );

    showMessage(
      "scrimMessage",
      "Scrims Point Table saved successfully!",
      "success"
    );

  } catch (error) {
    showMessage("scrimMessage", "Firebase Error: " + error.message, "error");
  } finally {
    button.disabled = false;
    button.textContent = "Save Scrims Point Table";
  }
}


/* =========================================
   CREATE TOURNAMENT POINT TABLE
========================================= */

async function createTournamentTable() {
  const tournamentId = $("tournamentSelect").value;
  const roundKey = $("roundSelect").value;
  const groupKey = $("groupSelect").value;

  if (!tournamentId || !roundKey || !groupKey) {
    showMessage(
      "tournamentMessage",
      "Select tournament, round and group first.",
      "error"
    );
    return;
  }

  if (!isEnabled(tournaments[tournamentId])) {
    showMessage("tournamentMessage", "Tournament is not enabled.", "error");
    return;
  }

  const round = currentStructure.rounds[roundKey];
  const group = (currentStructure.groups[roundKey] || {})[groupKey];

  if (!round || !group) {
    showMessage(
      "tournamentMessage",
      "Selected round or group does not exist.",
      "error"
    );
    return;
  }

  const path =
    `tournamentPointTables/${tournamentId}/${roundKey}/${groupKey}`;

  const button = $("createTournamentBtn");

  button.disabled = true;
  button.textContent = "Creating...";

  try {
    const tableRef = ref(db, path);
    const existing = await get(tableRef);

    if (existing.exists()) {
      currentTournamentPath = null;
      $("tournamentEditor").classList.add("hidden");

      showMessage(
        "tournamentMessage",
        "A point table already exists for this round and group.",
        "error"
      );

      return;
    }

    currentTournamentPath = path;

    createTeamRows("tournamentRows");

    const roundName = typeof round === "string" ? round : round.name;
    const groupName = typeof group === "string" ? group : group.name;

    $("selectedTournamentInfo").textContent =
      `${getTournamentName(tournaments[tournamentId])} | ${roundName} | ${groupName}`;

    $("tournamentEditor").classList.remove("hidden");

    showMessage(
      "tournamentMessage",
      "New Tournament Point Table created.",
      "success"
    );

    $("tournamentEditor").scrollIntoView({
      behavior: "smooth",
      block: "start"
    });

  } catch (error) {
    showMessage(
      "tournamentMessage",
      "Firebase Error: " + error.message,
      "error"
    );
  } finally {
    button.disabled = false;
    button.textContent = "Create New Point Table";
  }
}


/* =========================================
   SAVE TOURNAMENT POINT TABLE
========================================= */

async function saveTournamentTable() {
  if (!currentTournamentPath) {
    showMessage(
      "tournamentMessage",
      "Create a new point table first.",
      "error"
    );
    return;
  }

  const tournamentId = $("tournamentSelect").value;

  if (!isEnabled(tournaments[tournamentId])) {
    showMessage("tournamentMessage", "Tournament is not enabled.", "error");
    return;
  }

  const roundKey = $("roundSelect").value;
  const groupKey = $("groupSelect").value;

  const rows = getTableRows("tournamentRows");
  const validation = validateRows(rows);

  if (validation) {
    showMessage("tournamentMessage", validation, "error");
    return;
  }

  const button = $("saveTournamentBtn");

  button.disabled = true;
  button.textContent = "Saving...";

  try {
    const round = currentStructure.rounds[roundKey];
    const group = (currentStructure.groups[roundKey] || {})[groupKey];

    const roundName = typeof round === "string" ? round : round.name;
    const groupName = typeof group === "string" ? group : group.name;

    await set(
      ref(db, currentTournamentPath),
      {
        tournamentId,
        tournamentName: getTournamentName(tournaments[tournamentId]),
        roundKey,
        round: roundName,
        groupKey,
        group: groupName,
        rows,
        updatedAt: new Date().toISOString()
      }
    );

    showMessage(
      "tournamentMessage",
      "Tournament Point Table saved successfully!",
      "success"
    );

  } catch (error) {
    showMessage(
      "tournamentMessage",
      "Firebase Error: " + error.message,
      "error"
    );
  } finally {
    button.disabled = false;
    button.textContent = "Save Tournament Point Table";
  }
}


/* =========================================
   EVENT LISTENERS
========================================= */

// Structure tournament selection
$("structureTournamentSelect").addEventListener("change", async () => {
  const tournamentId = $("structureTournamentSelect").value;

  await loadTournamentStructure(tournamentId);
  showMessage("structureMessage", "");
});

// Round selection for creating groups
$("structureRoundSelect").addEventListener("change", () => {
  $("newGroupName").value = "";
});

// Tournament point-table selection
$("tournamentSelect").addEventListener("change", async () => {
  const tournamentId = $("tournamentSelect").value;

  currentTournamentPath = null;
  $("tournamentEditor").classList.add("hidden");

  await loadTournamentStructure(tournamentId);
});

// Update group dropdown when round changes
$("roundSelect").addEventListener("change", () => {
  currentTournamentPath = null;
  $("tournamentEditor").classList.add("hidden");
  updateGroupDropdown();
});

// Scrims selection changes
$("scrimDate").addEventListener("change", () => {
  currentScrimKey = null;
  $("scrimEditor").classList.add("hidden");
  showMessage("scrimMessage", "Date changed. Create a new point table.");
});

$("scrimTime").addEventListener("change", () => {
  currentScrimKey = null;
  $("scrimEditor").classList.add("hidden");
  showMessage("scrimMessage", "Time changed. Create a new point table.");
});

/* =========================================
   BUTTON EVENTS
========================================= */

$("createRoundBtn").addEventListener("click", createRound);
$("createGroupBtn").addEventListener("click", createGroup);

$("createScrimBtn").addEventListener("click", createScrimTable);
$("saveScrimBtn").addEventListener("click", saveScrimTable);

$("createTournamentBtn").addEventListener("click", createTournamentTable);
$("saveTournamentBtn").addEventListener("click", saveTournamentTable);

$("refreshTournamentBtn").addEventListener("click", loadPublishedTournaments);


/* =========================================
   INITIALIZE
========================================= */

async function initializeAdminPanel() {
  console.log("GT ESPORTS Point Table Admin Initializing...");

  await loadPublishedTournaments();

  console.log("GT ESPORTS Point Table Admin Ready.");
}

initializeAdminPanel();
