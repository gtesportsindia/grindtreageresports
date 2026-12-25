
import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";

import {
  getDatabase,
  ref,
  push,
  set,
  update,
  remove,
  onValue
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

import {
  getAuth,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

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
const auth = getAuth(app);
const tournamentRef = ref(db, "tournaments");

// =====================================
// ELEMENTS
// =====================================

const $ = id => document.getElementById(id);

const form = $("tournamentForm");
const list = $("tournamentList");
const loading = $("loadingState");
const empty = $("emptyState");

const saveBtn = $("saveBtn");
const cancelBtn = $("cancelEditBtn");

const connectionStatus = $("connectionStatus");
const formMessage = $("formMessage");

const bannerInput = $("banner");
const bannerPreview = $("bannerPreview");

const sponsorFields = $("sponsorFields");
const roadmapFields = $("roadmapFields");
const finalistFields = $("finalistFields");

let currentUser = null;
let tournaments = {};

// =====================================
// HELPERS
// =====================================

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function showMessage(message, error = false) {
  formMessage.textContent = message;
  formMessage.style.color = error ? "#ff8794" : "#c58cff";
}

function setConnection(message, connected = false) {
  connectionStatus.textContent = message;
  connectionStatus.style.color = connected ? "#8ee0a7" : "#ff8794";
}

function getValue(id) {
  const element = $(id);
  return element ? element.value.trim() : "";
}

// =====================================
// BANNER PREVIEW
// =====================================

bannerInput.addEventListener("input", () => {
  const url = bannerInput.value.trim();

  if (url) {
    bannerPreview.src = url;
    bannerPreview.hidden = false;
  } else {
    bannerPreview.removeAttribute("src");
    bannerPreview.hidden = true;
  }
});

bannerPreview.addEventListener("error", () => {
  bannerPreview.hidden = true;
});

// =====================================
// DYNAMIC FIELD CREATOR
// =====================================

function createField(label, field, placeholder, type = "text") {
  return `
    <div class="field">
      <label>${escapeHTML(label)}</label>
      <input
        type="${type}"
        data-field="${field}"
        placeholder="${escapeHTML(placeholder)}"
      >
    </div>
  `;
}

// =====================================
// ADD DYNAMIC ITEM
// =====================================

function addDynamicItem(container, type, data = {}) {
  if (!container) return;

  let fields = "";

  if (type === "sponsor") {
    fields = `
      ${createField("Sponsor Name", "name", "Official Sponsor")}
      ${createField("Sponsor Logo URL (ImgBB)", "image", "https://i.ibb.co/example/logo.png", "url")}
    `;
  }

  if (type === "roadmap") {
    fields = `
      ${createField("Stage Name", "name", "Registration Opens / Qualifiers / Grand Final")}
      ${createField("Stage Date", "date", "", "date")}
      ${createField("Stage Description", "description", "Enter stage details")}
    `;
  }

  if (type === "finalist") {
    fields = `
      ${createField("Team Name", "name", "Grand Final Team")}
      ${createField("Final Rank", "rank", "1 / 2 / 3 / 4")}
    `;
  }

  const item = document.createElement("div");
  item.className = "admin-dynamic-item";
  item.dataset.type = type;

  item.innerHTML = `
    <div class="section-title">
      <h2>${type.toUpperCase()}</h2>

      <button type="button" class="remove-dynamic-btn">
        <i class="fa-solid fa-trash"></i>
        REMOVE
      </button>
    </div>

    <div class="form-grid">
      ${fields}
    </div>
  `;

  Object.entries(data || {}).forEach(([key, value]) => {
    const input = item.querySelector(`[data-field="${key}"]`);
    if (input) input.value = value ?? "";
  });

  item.querySelector(".remove-dynamic-btn").addEventListener("click", () => {
    item.remove();
  });

  container.appendChild(item);
}

// =====================================
// GET DYNAMIC DATA
// =====================================

function getDynamicData(container) {
  if (!container) return [];

  return [...container.querySelectorAll(".admin-dynamic-item")]
    .map(item => {
      const data = {};

      item.querySelectorAll("[data-field]").forEach(input => {
        data[input.dataset.field] = input.value.trim();
      });

      return data;
    })
    .filter(item =>
      Object.values(item).some(value => value !== "")
    );
}

// =====================================
// LOAD DYNAMIC DATA
// =====================================

function loadDynamicData(container, type, data) {
  if (!container) return;

  container.innerHTML = "";

  if (!Array.isArray(data)) return;

  data.forEach(item => {
    addDynamicItem(container, type, item);
  });
}

// =====================================
// ADD BUTTONS
// =====================================

$("addSponsor").addEventListener("click", () => {
  addDynamicItem(sponsorFields, "sponsor");
});

$("addRoadmap").addEventListener("click", () => {
  addDynamicItem(roadmapFields, "roadmap");
});

$("addFinalist").addEventListener("click", () => {
  addDynamicItem(finalistFields, "finalist");
});

// =====================================
// FORM DATA
// =====================================

function getTournamentData() {
  return {
    name: getValue("name"),
    game: getValue("game"),
    description: getValue("description"),
    prize: getValue("prize"),
    entryFee: getValue("entryFee"),
    slots: getValue("slots"),
    format: getValue("format"),
    date: getValue("date"),
    status: getValue("status"),
    banner: getValue("banner"),
    detailsUrl: getValue("detailsUrl") || "register.html",

    sheetUrl: getValue("sheetUrl"),
qrUrl: getValue("qrUrl"),
    sponsors: getDynamicData(sponsorFields),
    roadmap: getDynamicData(roadmapFields),
    finalists: getDynamicData(finalistFields),

    enabled: $("enabled").checked,
    updatedAt: Date.now()
  };
}

// =====================================
// CREATE / UPDATE TOURNAMENT
// =====================================

form.addEventListener("submit", async event => {
  event.preventDefault();

  if (!currentUser) {
    showMessage("Please login with your admin account first.", true);
    return;
  }

  const data = getTournamentData();

  if (
    !data.name ||
    !data.prize ||
    !data.entryFee ||
    !data.slots ||
    !data.date
  ) {
    showMessage("Please fill all required fields.", true);
    return;
  }

  saveBtn.disabled = true;
  saveBtn.textContent = "SAVING...";

  const id = getValue("tournamentId");

  try {
    if (id) {
      await update(ref(db, "tournaments/" + id), data);
      showMessage("Tournament updated successfully.");
    } else {
      const newTournamentRef = push(tournamentRef);

      await set(newTournamentRef, {
        ...data,
        createdAt: Date.now()
      });

      showMessage("Tournament created successfully.");
    }

    resetForm();

  } catch (error) {
    console.error("Tournament save error:", error);
    showMessage("Save failed: " + error.message, true);

  } finally {
    saveBtn.disabled = false;
    saveBtn.innerHTML =
      '<i class="fa-solid fa-plus"></i> CREATE TOURNAMENT';
  }
});

// =====================================
// LOAD TOURNAMENTS
// =====================================

onValue(tournamentRef, snapshot => {
  loading.hidden = true;
  tournaments = {};

  if (snapshot.exists()) {
    snapshot.forEach(child => {
      tournaments[child.key] = child.val() || {};
    });
  }

  renderTournaments();
  setConnection("FIREBASE CONNECTED", true);

}, error => {
  loading.hidden = true;
  setConnection("DATABASE ERROR");

  list.innerHTML = "";
  empty.hidden = false;
  empty.textContent = "Firebase error: " + error.message;

  console.error("Tournament load error:", error);
});

// =====================================
// RENDER TOURNAMENT LIST
// =====================================

function renderTournaments() {
  const entries = Object.entries(tournaments);

  $("tournamentCount").textContent = `${entries.length} EVENTS`;

  list.innerHTML = "";
  empty.hidden = entries.length > 0;

  entries.forEach(([id, t]) => {
    const status = String(t.status || "upcoming").toUpperCase();

    const banner = t.banner
      ? `<img src="${escapeHTML(t.banner)}" alt=""
           onerror="this.style.visibility='hidden'">`
      : `<div></div>`;

    const card = document.createElement("div");
    card.className = "admin-tournament";

    card.innerHTML = `
      ${banner}

      <div class="t-info">
        <h3>${escapeHTML(t.name || "Unnamed Tournament")}</h3>

        <p>${escapeHTML(t.game || "Game not set")}</p>

        <p>
          Prize: ${escapeHTML(t.prize || "TBA")}
          | Entry: ${escapeHTML(t.entryFee ?? t.entry ?? "TBA")}
        </p>

        <p>
          Slots: ${escapeHTML(t.slots || "TBA")}
          | Date: ${escapeHTML(t.date || "TBA")}
        </p>

        <span class="t-status">
          ${escapeHTML(status)} ·
          ${t.enabled === false ? "DISABLED" : "ENABLED"}
        </span>
      </div>

      <div class="t-actions">
        <button type="button" class="edit-btn">
          <i class="fa-solid fa-pen"></i> EDIT
        </button>

        <button type="button" class="toggle-btn">
          ${t.enabled === false ? "ENABLE" : "DISABLE"}
        </button>

        <button type="button" class="delete-btn">
          <i class="fa-solid fa-trash"></i> DELETE
        </button>
      </div>
    `;

    card.querySelector(".edit-btn").addEventListener("click", () => {
      editTournament(id);
    });

    card.querySelector(".toggle-btn").addEventListener("click", () => {
      toggleTournament(id);
    });

    card.querySelector(".delete-btn").addEventListener("click", () => {
      deleteTournament(id);
    });

    list.appendChild(card);
  });
}

// =====================================
// EDIT TOURNAMENT
// =====================================

function editTournament(id) {
  const t = tournaments[id];
  if (!t) return;

  $("tournamentId").value = id;

  $("name").value = t.name || "";
  $("game").value = t.game || "Free Fire MAX";
  $("description").value = t.description || "";
  $("prize").value = t.prize || "";
  $("entryFee").value = t.entryFee ?? t.entry ?? "";

  $("slots").value = t.slots || "";
  $("format").value = t.format || "Squad";
  $("date").value = t.date || "";
  $("status").value = t.status || "upcoming";
  $("banner").value = t.banner || "";

  $("detailsUrl").value = t.detailsUrl || "register.html";
  $("sheetUrl").value = t.sheetUrl || "";

  $("enabled").checked = t.enabled !== false;

  if (t.banner) {
    bannerPreview.src = t.banner;
    bannerPreview.hidden = false;
  } else {
    bannerPreview.removeAttribute("src");
    bannerPreview.hidden = true;
  }

  loadDynamicData(sponsorFields, "sponsor", t.sponsors);
  loadDynamicData(roadmapFields, "roadmap", t.roadmap);
  loadDynamicData(finalistFields, "finalist", t.finalists);

  $("formTitle").textContent = "EDIT TOURNAMENT";
  $("editLabel").textContent = "EDIT MODE";

  saveBtn.innerHTML =
    '<i class="fa-solid fa-floppy-disk"></i> SAVE CHANGES';

  cancelBtn.hidden = false;

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });

  showMessage("Editing: " + t.name);
}

// =====================================
// ENABLE / DISABLE
// =====================================

async function toggleTournament(id) {
  if (!currentUser) {
    alert("Please login first.");
    return;
  }

  const t = tournaments[id];
  if (!t) return;

  const nextValue = t.enabled === false;

  try {
    await update(ref(db, "tournaments/" + id), {
      enabled: nextValue,
      updatedAt: Date.now()
    });
  } catch (error) {
    alert("Update failed: " + error.message);
  }
}

// =====================================
// DELETE TOURNAMENT
// =====================================

async function deleteTournament(id) {
  if (!currentUser) {
    alert("Please login first.");
    return;
  }

  const t = tournaments[id];
  if (!t) return;

  const confirmed = confirm(
    `Delete "${t.name}" permanently?`
  );

  if (!confirmed) return;

  try {
    await remove(ref(db, "tournaments/" + id));

    if (getValue("tournamentId") === id) {
      resetForm();
    }

    showMessage("Tournament deleted successfully.");

  } catch (error) {
    alert("Delete failed: " + error.message);
  }
}

// =====================================
// RESET FORM
// =====================================

function resetForm() {
  form.reset();

  $("tournamentId").value = "";
  $("enabled").checked = true;

  bannerPreview.removeAttribute("src");
  bannerPreview.hidden = true;

  sponsorFields.innerHTML = "";
  roadmapFields.innerHTML = "";
  finalistFields.innerHTML = "";

  $("formTitle").textContent = "CREATE TOURNAMENT";
  $("editLabel").textContent = "NEW EVENT";

  saveBtn.innerHTML =
    '<i class="fa-solid fa-plus"></i> CREATE TOURNAMENT';

  cancelBtn.hidden = true;
}

// =====================================
// CANCEL EDIT
// =====================================

cancelBtn.addEventListener("click", () => {
  resetForm();
  showMessage("Edit cancelled.");
});

// =====================================
// AUTH STATUS
// =====================================

onAuthStateChanged(auth, user => {
  currentUser = user;

  if (user) {
    setConnection("FIREBASE CONNECTED", true);
  } else {
    setConnection("LOGIN REQUIRED");

    showMessage(
      "Login with an authorized admin account to create, edit or delete tournaments.",
      true
    );
  }
});

console.log("GT ESPORTS Tournament Admin Connected");
