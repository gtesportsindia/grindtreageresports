
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";

import {
    getDatabase,
    ref,
    get
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-database.js";


/* ==========================================
   FIREBASE CONFIGURATION
========================================== */

const firebaseConfig = {
    apiKey: "AIzaSyAxxvbQlbvqtedhoicrijzAlljIjKeejWw",
    authDomain: "grind-treager.firebaseapp.com",
    databaseURL: "https://grind-treager-default-rtdb.firebaseio.com",
    projectId: "grind-treager",
    storageBucket: "grind-treager.firebasestorage.app",
    messagingSenderId: "236334920342",
    appId: "1:236334920342:web:5ae959f81b41541f5608b7"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);


/* ==========================================
   DOM ELEMENTS
========================================== */

// Tabs
const scrimsTab = document.getElementById("scrimsTab");
const tournamentsTab = document.getElementById("tournamentsTab");

const scrimsPanel = document.getElementById("scrimsPanel");
const tournamentsPanel = document.getElementById("tournamentsPanel");


// Scrims
const scrimDate = document.getElementById("scrimDate");
const scrimTime = document.getElementById("scrimTime");

const viewScrimResultBtn =
    document.getElementById("viewScrimResultBtn");

const scrimPointTableBody =
    document.getElementById("scrimPointTableBody");

const scrimTableCard =
    document.getElementById("scrimTableCard");

const scrimResultInfo =
    document.getElementById("scrimResultInfo");

const scrimResultDate =
    document.getElementById("scrimResultDate");

const scrimResultTime =
    document.getElementById("scrimResultTime");

const scrimMessage =
    document.getElementById("scrimMessage");


// Tournament
const resultTournamentSelect =
    document.getElementById("resultTournamentSelect");

const resultRoundSelect =
    document.getElementById("resultRoundSelect");

const resultGroupSelect =
    document.getElementById("resultGroupSelect");

const viewTournamentResultBtn =
    document.getElementById("viewTournamentResultBtn");

const tournamentPointTableBody =
    document.getElementById("tournamentPointTableBody");

const tournamentTableCard =
    document.getElementById("tournamentTableCard");

const tournamentResultInfo =
    document.getElementById("tournamentResultInfo");

const tournamentResultName =
    document.getElementById("tournamentResultName");

const tournamentResultRound =
    document.getElementById("tournamentResultRound");

const tournamentResultGroup =
    document.getElementById("tournamentResultGroup");

const tournamentMessage =
    document.getElementById("tournamentMessage");


/* ==========================================
   GLOBAL DATA
========================================== */

let scrimRecords = {};

let selectedTournamentData = null;
let selectedTournamentName = "";

let selectedRoundName = "";
let selectedGroupName = "";


/* ==========================================
   COMMON HELPERS
========================================== */

function showMessage(element, message, icon = "fa-circle-info") {

    element.hidden = false;

    element.innerHTML = `
        <i class="fa-solid ${icon}"></i>
        <p>${message}</p>
    `;
}


function hideResult(card, info) {

    card.hidden = true;
    info.hidden = true;

}


function setLoading(button, loading, originalText) {

    button.disabled = loading;

    if (loading) {

        button.innerHTML = `
            <i class="fa-solid fa-spinner fa-spin"></i>
            LOADING...
        `;

    } else {

        button.innerHTML = originalText;

    }

}


function cleanText(value) {

    return String(value ?? "").trim();

}


function safeNumber(value) {

    const number = Number(value);

    return Number.isFinite(number) ? number : 0;

}


function getDisplayName(data, fallback = "Unknown") {

    return (
        data?.name ||
        data?.tournamentName ||
        data?.title ||
        fallback
    );

}


/* ==========================================
   TAB SWITCHING
========================================== */

function switchTab(tabName) {

    const isScrims = tabName === "scrims";

    scrimsTab.classList.toggle("active", isScrims);

    tournamentsTab.classList.toggle(
        "active",
        !isScrims
    );

    scrimsPanel.classList.toggle(
        "active",
        isScrims
    );

    tournamentsPanel.classList.toggle(
        "active",
        !isScrims
    );

}


scrimsTab.addEventListener("click", () => {

    switchTab("scrims");

});


tournamentsTab.addEventListener("click", () => {

    switchTab("tournaments");

});


/* ==========================================
   SCRIMS DATE / TIME HELPERS
========================================== */

function getScrimDateTime(key, data) {

    let date =
        data.date ||
        data.scrimDate ||
        data.matchDate ||
        "";

    let time =
        data.time ||
        data.scrimTime ||
        data.matchTime ||
        "";

    // Fallback Firebase key:
    // Example: 2026-12-23_14:00

    if (!date || !time) {

        const match = String(key).match(
            /^(\d{4}-\d{2}-\d{2})[_ ](.+)$/
        );

        if (match) {

            if (!date) date = match[1];

            if (!time) {
                time = match[2].replace(/-/g, ":");
            }

        }

    }

    return {
        date: cleanText(date),
        time: cleanText(time)
    };

}


/* ==========================================
   LOAD SCRIMS FROM FIREBASE
========================================== */

async function loadScrimRecords() {

    try {

        showMessage(
            scrimMessage,
            "Loading available scrims...",
            "fa-spinner fa-spin"
        );

        const snapshot = await get(
            ref(db, "scrimsPointTables")
        );

        scrimRecords = snapshot.exists()
            ? snapshot.val()
            : {};

        populateScrimDates();

        if (Object.keys(scrimRecords).length === 0) {

            showMessage(
                scrimMessage,
                "No scrim results are available yet."
            );

        } else {

            showMessage(
                scrimMessage,
                "Select a date and time to view scrim results."
            );

        }

    } catch (error) {

        console.error("Scrims loading error:", error);

        showMessage(
            scrimMessage,
            "Unable to load scrim results. Please try again.",
            "fa-triangle-exclamation"
        );

    }

}


/* ==========================================
   POPULATE SCRIM DATES
========================================== */

function populateScrimDates() {

    const dates = new Set();

    Object.entries(scrimRecords).forEach(([key, data]) => {

        const info = getScrimDateTime(key, data || {});

        if (info.date) {
            dates.add(info.date);
        }

    });

    const sortedDates = [...dates].sort().reverse();

    scrimDate.innerHTML = `
        <option value="">Select date</option>
    `;

    sortedDates.forEach(date => {

        const option = document.createElement("option");

        option.value = date;
        option.textContent = date;

        scrimDate.appendChild(option);

    });

}


/* ==========================================
   DATE CHANGE - LOAD TIMES
========================================== */

scrimDate.addEventListener("change", () => {

    const selectedDate = scrimDate.value;

    scrimTime.innerHTML = `
        <option value="">Select time</option>
    `;

    scrimTime.disabled = true;
    viewScrimResultBtn.disabled = true;

    hideResult(scrimTableCard, scrimResultInfo);

    scrimPointTableBody.innerHTML = "";

    if (!selectedDate) {

        showMessage(
            scrimMessage,
            "Select a date to view available scrim times."
        );

        return;

    }

    const availableTimes = [];

    Object.entries(scrimRecords).forEach(([key, data]) => {

        const info = getScrimDateTime(key, data || {});

        if (
            info.date === selectedDate &&
            info.time
        ) {

            availableTimes.push(info.time);

        }

    });

    const uniqueTimes = [...new Set(availableTimes)].sort();

    if (uniqueTimes.length === 0) {

        showMessage(
            scrimMessage,
            "No scrim results found for this date."
        );

        return;

    }

    uniqueTimes.forEach(time => {

        const option = document.createElement("option");

        option.value = time;
        option.textContent = time;

        scrimTime.appendChild(option);

    });

    scrimTime.disabled = false;

    showMessage(
        scrimMessage,
        "Select a time to view the scrim result."
    );

});


/* ==========================================
   TIME CHANGE
========================================== */

scrimTime.addEventListener("change", () => {

    viewScrimResultBtn.disabled = !scrimTime.value;

    hideResult(scrimTableCard, scrimResultInfo);

    scrimPointTableBody.innerHTML = "";

    if (scrimTime.value) {

        showMessage(
            scrimMessage,
            "Click View Scrim Result to load the point table."
        );

    }

});


/* ==========================================
   FIND SCRIM RECORD
========================================== */

function findScrimRecord(date, time) {

    for (const [key, data] of Object.entries(scrimRecords)) {

        const info = getScrimDateTime(key, data || {});

        if (
            info.date === date &&
            info.time === time
        ) {

            return data;

        }

    }

    return null;

}


/* ==========================================
   VIEW SCRIM RESULT
========================================== */

viewScrimResultBtn.addEventListener("click", async () => {

    const date = scrimDate.value;
    const time = scrimTime.value;

    if (!date || !time) return;

    setLoading(
        viewScrimResultBtn,
        true,
        `<i class="fa-solid fa-magnifying-glass"></i> VIEW SCRIM RESULT`
    );

    hideResult(scrimTableCard, scrimResultInfo);

    try {

        const record = findScrimRecord(date, time);

        if (!record) {

            showMessage(
                scrimMessage,
                "No result found for the selected date and time."
            );

            return;

        }

        const rows = Array.isArray(record.rows)
            ? record.rows
            : [];

        if (rows.length === 0) {

            showMessage(
                scrimMessage,
                "The selected scrim does not have any point table data yet."
            );

            return;

        }

        renderPointTable(
            rows,
            scrimPointTableBody
        );

        scrimResultDate.textContent = date;
        scrimResultTime.textContent = time;

        scrimResultInfo.hidden = false;
        scrimTableCard.hidden = false;

        scrimMessage.hidden = true;

    } catch (error) {

        console.error("Scrim result error:", error);

        showMessage(
            scrimMessage,
            "Unable to load this scrim result.",
            "fa-triangle-exclamation"
        );

    } finally {

        setLoading(
            viewScrimResultBtn,
            false,
            `<i class="fa-solid fa-magnifying-glass"></i> VIEW SCRIM RESULT`
        );

    }

});


/* ==========================================
   LOAD TOURNAMENTS
========================================== */

async function loadTournaments() {

    try {

        resultTournamentSelect.innerHTML = `
            <option value="">Loading tournaments...</option>
        `;

        const snapshot = await get(
            ref(db, "tournaments")
        );

        resultTournamentSelect.innerHTML = `
            <option value="">Select tournament</option>
        `;

        if (!snapshot.exists()) {

            resultTournamentSelect.innerHTML = `
                <option value="">No tournaments found</option>
            `;

            return;

        }

        const tournaments = snapshot.val();

        Object.entries(tournaments).forEach(([id, data]) => {

            if (!data || data.enabled !== true) return;

            const option = document.createElement("option");

            option.value = id;

            option.textContent = getDisplayName(
                data,
                "Tournament"
            );

            resultTournamentSelect.appendChild(option);

        });

        if (resultTournamentSelect.options.length === 1) {

            resultTournamentSelect.innerHTML = `
                <option value="">No active tournaments found</option>
            `;

        }

    } catch (error) {

        console.error("Tournament loading error:", error);

        resultTournamentSelect.innerHTML = `
            <option value="">Unable to load tournaments</option>
        `;

    }

}


/* ==========================================
   RESET TOURNAMENT FILTERS
========================================== */

function resetTournamentFilters() {

    resultRoundSelect.innerHTML = `
        <option value="">Select tournament first</option>
    `;

    resultGroupSelect.innerHTML = `
        <option value="">Select round first</option>
    `;

    resultRoundSelect.disabled = true;
    resultGroupSelect.disabled = true;

    viewTournamentResultBtn.disabled = true;

    hideResult(
        tournamentTableCard,
        tournamentResultInfo
    );

    tournamentPointTableBody.innerHTML = "";

}


/* ==========================================
   TOURNAMENT CHANGE
========================================== */

resultTournamentSelect.addEventListener(
    "change",
    async () => {

        resetTournamentFilters();

        const tournamentId = resultTournamentSelect.value;

        selectedTournamentData = null;
        selectedTournamentName = "";

        if (!tournamentId) {

            showMessage(
                tournamentMessage,
                "Select a tournament to continue."
            );

            return;

        }

        showMessage(
            tournamentMessage,
            "Loading tournament rounds...",
            "fa-spinner fa-spin"
        );

        try {

            const tournamentSnapshot = await get(
                ref(db, `tournaments/${tournamentId}`)
            );

            if (!tournamentSnapshot.exists()) {

                showMessage(
                    tournamentMessage,
                    "Tournament information not found."
                );

                return;

            }

            selectedTournamentData = tournamentSnapshot.val();

            selectedTournamentName = getDisplayName(
                selectedTournamentData,
                "Tournament"
            );

            const roundSnapshot = await get(
                ref(
                    db,
                    `tournamentStructures/${tournamentId}/rounds`
                )
            );

            if (!roundSnapshot.exists()) {

                showMessage(
                    tournamentMessage,
                    "No rounds have been created for this tournament."
                );

                return;

            }

            const rounds = roundSnapshot.val();

            resultRoundSelect.innerHTML = `
                <option value="">Select round</option>
            `;

            Object.entries(rounds).forEach(([key, data]) => {

                const option = document.createElement("option");

                option.value = key;

                option.textContent =
                    data.name ||
                    key.replace(/_/g, " ");

                resultRoundSelect.appendChild(option);

            });

            resultRoundSelect.disabled = false;

            showMessage(
                tournamentMessage,
                "Select a round to view available groups."
            );

        } catch (error) {

            console.error("Round loading error:", error);

            showMessage(
                tournamentMessage,
                "Unable to load tournament rounds.",
                "fa-triangle-exclamation"
            );

        }

    }
);


/* ==========================================
   ROUND CHANGE - LOAD GROUPS
========================================== */

resultRoundSelect.addEventListener(
    "change",
    async () => {

        resultGroupSelect.innerHTML = `
            <option value="">Select group</option>
        `;

        resultGroupSelect.disabled = true;
        viewTournamentResultBtn.disabled = true;

        hideResult(
            tournamentTableCard,
            tournamentResultInfo
        );

        tournamentPointTableBody.innerHTML = "";

        const tournamentId = resultTournamentSelect.value;
        const roundKey = resultRoundSelect.value;

        if (!tournamentId || !roundKey) {

            showMessage(
                tournamentMessage,
                "Select a round to continue."
            );

            return;

        }

        showMessage(
            tournamentMessage,
            "Loading groups...",
            "fa-spinner fa-spin"
        );

        try {

            const snapshot = await get(
                ref(
                    db,
                    `tournamentStructures/${tournamentId}/groups/${roundKey}`
                )
            );

            if (!snapshot.exists()) {

                showMessage(
                    tournamentMessage,
                    "No groups found in this round."
                );

                return;

            }

            const groups = snapshot.val();

            Object.entries(groups).forEach(([key, data]) => {

                const option = document.createElement("option");

                option.value = key;

                option.textContent =
                    data.name ||
                    key.replace(/_/g, " ");

                resultGroupSelect.appendChild(option);

            });

            resultGroupSelect.disabled = false;

            showMessage(
                tournamentMessage,
                "Select a group to view its result."
            );

        } catch (error) {

            console.error("Group loading error:", error);

            showMessage(
                tournamentMessage,
                "Unable to load tournament groups.",
                "fa-triangle-exclamation"
            );

        }

    }
);


/* ==========================================
   GROUP CHANGE
========================================== */

resultGroupSelect.addEventListener("change", () => {

    const ready =
        resultTournamentSelect.value &&
        resultRoundSelect.value &&
        resultGroupSelect.value;

    viewTournamentResultBtn.disabled = !ready;

    hideResult(
        tournamentTableCard,
        tournamentResultInfo
    );

    tournamentPointTableBody.innerHTML = "";

    if (ready) {

        showMessage(
            tournamentMessage,
            "Click View Tournament Result to load the point table."
        );

    }

});

/* ==========================================
   VIEW TOURNAMENT RESULT
========================================== */

viewTournamentResultBtn.addEventListener(
    "click",
    async () => {

        const tournamentId = resultTournamentSelect.value;
        const roundKey = resultRoundSelect.value;
        const groupKey = resultGroupSelect.value;

        if (!tournamentId || !roundKey || !groupKey) return;

        setLoading(
            viewTournamentResultBtn,
            true,
            `<i class="fa-solid fa-magnifying-glass"></i> VIEW TOURNAMENT RESULT`
        );

        hideResult(
            tournamentTableCard,
            tournamentResultInfo
        );

        try {

            const resultPath =
                `tournamentPointTables/${tournamentId}/${roundKey}/${groupKey}`;

            const snapshot = await get(
                ref(db, resultPath)
            );

            if (!snapshot.exists()) {

                showMessage(
                    tournamentMessage,
                    "No result found for the selected tournament, round and group."
                );

                return;

            }

            const result = snapshot.val();

            const rows = Array.isArray(result.rows)
                ? result.rows
                : [];

            if (rows.length === 0) {

                showMessage(
                    tournamentMessage,
                    "This group does not have any point table data yet."
                );

                return;

            }

            renderPointTable(
                rows,
                tournamentPointTableBody
            );

            selectedRoundName =
                result.round ||
                resultRoundSelect.options[
                    resultRoundSelect.selectedIndex
                ].textContent;

            selectedGroupName =
                result.group ||
                resultGroupSelect.options[
                    resultGroupSelect.selectedIndex
                ].textContent;

            tournamentResultName.textContent =
                selectedTournamentName;

            tournamentResultRound.textContent =
                selectedRoundName;

            tournamentResultGroup.textContent =
                selectedGroupName;

            tournamentResultInfo.hidden = false;
            tournamentTableCard.hidden = false;

            tournamentMessage.hidden = true;

        } catch (error) {

            console.error("Tournament result error:", error);

            showMessage(
                tournamentMessage,
                "Unable to load tournament result.",
                "fa-triangle-exclamation"
            );

        } finally {

            setLoading(
                viewTournamentResultBtn,
                false,
                `<i class="fa-solid fa-magnifying-glass"></i> VIEW TOURNAMENT RESULT`
            );

        }

    }
);


/* ==========================================
   POINT TABLE VALUE CALCULATION
   TOTAL = KILLS + PLACE
========================================== */

function getRowValues(row) {

    const kills = safeNumber(
        row.kills ?? row.kill ?? row.killPoints
    );

    const placement = safeNumber(
        row.place ??
        row.placement ??
        row.placementPoints
    );

    const booyah = safeNumber(
        row.booyah ?? row.b
    );

    const total =
        row.total !== undefined &&
        row.total !== null &&
        row.total !== ""
            ? safeNumber(row.total)
            : kills + placement;

    return {
        kills,
        placement,
        booyah,
        total
    };

}


/* ==========================================
   CREATE TOP 3 PODIUM
========================================== */

function createPodium(sortedRows, card) {

    let podium = card.querySelector(".podium-section");

    if (!podium) {

        podium = document.createElement("div");

        podium.className = "podium-section";

        const heading = card.querySelector(".table-heading");

        heading.insertAdjacentElement(
            "afterend",
            podium
        );

    }

    podium.innerHTML = "";

    const podiumOrder = [
        {
            rank: 1,
            className: "first",
            label: "CHAMPION"
        },
        {
            rank: 2,
            className: "second",
            label: "RUNNER UP"
        },
        {
            rank: 3,
            className: "third",
            label: "TOP 3"
        }
    ];

    podiumOrder.forEach(position => {

        const item = sortedRows[position.rank - 1];

        if (!item) return;

        const teamName = cleanText(
            item.teamName ||
            item.team ||
            item.name ||
            item.team_name ||
            "Unknown Team"
        );

        const values = item.values;

        const podiumCard = document.createElement("div");

        podiumCard.className =
            `podium-card ${position.className}`;

        const rank = document.createElement("div");

        rank.className = "podium-rank";

        rank.textContent = `#${position.rank}`;


        const label = document.createElement("div");

        label.className = "podium-label";

        label.textContent = position.label;


        const team = document.createElement("div");

        team.className = "podium-team";

        team.textContent = teamName;


        const points = document.createElement("strong");

        points.className = "podium-points";

        points.textContent = `${values.total} PTS`;


        const stats = document.createElement("div");

        stats.className = "podium-stats";

        stats.textContent =
            `${values.booyah} BOOYAH · ${values.kills} KILLS`;


        podiumCard.append(
            rank,
            label,
            team,
            points,
            stats
        );

        podium.appendChild(podiumCard);

    });

}


/* ==========================================
   RENDER COMPLETE POINT TABLE
========================================== */

function renderPointTable(rows, tableBody) {

    tableBody.innerHTML = "";

    // SORTING
    const sortedRows = rows
        .map((row, index) => ({
            ...row,
            originalIndex: index,
            values: getRowValues(row)
        }))
        .sort((a, b) => {

            // Highest total first
            if (b.values.total !== a.values.total) {
                return b.values.total - a.values.total;
            }

            // Highest kills first
            if (b.values.kills !== a.values.kills) {
                return b.values.kills - a.values.kills;
            }

            // Highest Booyah first
            if (b.values.booyah !== a.values.booyah) {
                return b.values.booyah - a.values.booyah;
            }

            // Original order for complete ties
            return a.originalIndex - b.originalIndex;

        });


    // FIND POINT TABLE CARD
    const card = tableBody.closest(".point-table-card");

    if (!card) {

        console.error("Point table card not found.");

        return;

    }


    // CREATE TOP 3 PODIUM
    createPodium(sortedRows, card);


    // RENDER FULL TABLE
    sortedRows.forEach((item, index) => {

        const teamName =
            item.teamName ||
            item.team ||
            item.name ||
            item.team_name ||
            "Unknown Team";

        const values = item.values;

        const tr = document.createElement("tr");

        const cells = [
            index + 1,
            teamName,
            values.booyah,
            values.kills,
            values.placement,
            values.total
        ];

        cells.forEach((value, cellIndex) => {

            const td = document.createElement("td");

            td.textContent = value;

            if (cellIndex === 0) {
                td.classList.add("result-rank");
            }

            if (cellIndex === 5) {
                td.classList.add("result-total");
            }

            tr.appendChild(td);

        });

        tableBody.appendChild(tr);

    });

}


/* ==========================================
   INITIALIZE PAGE
========================================== */

async function initializeResultsPage() {

    resetTournamentFilters();

    await Promise.all([
        loadScrimRecords(),
        loadTournaments()
    ]);

}


initializeResultsPage();
