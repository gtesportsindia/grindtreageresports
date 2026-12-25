
/* ============================================================
   GRIND TREAGER ESPORTS
   COMPLETE PROFILE SYSTEM
   PROFILE CREATION + EDIT PROFILE
   FIREBASE REALTIME DATABASE
============================================================ */

import {
    getApp,
    getApps
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";

import {
  getAuth,
  onAuthStateChanged,
  updateProfile,
  signOut
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";


import {
    getDatabase,
    ref,
    get,
    set,
    update
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

/* =========================================
   GT PROFILE MENU + LOGOUT
========================================= */

const menuBtn = document.getElementById("profileMenuBtn");
const drawer = document.getElementById("profileDrawer");
const logoutBtn = document.getElementById("gtLogoutBtn");

if (menuBtn && drawer) {

    menuBtn.addEventListener("click", function(e) {
        e.preventDefault();
        e.stopPropagation();

        const open = drawer.hidden;

        drawer.hidden = !open;
        drawer.classList.toggle("active", open);

        menuBtn.setAttribute("aria-expanded", String(open));
    });

    document.addEventListener("click", function(e) {

        if (!drawer.contains(e.target) && !menuBtn.contains(e.target)) {
            drawer.hidden = true;
            drawer.classList.remove("active");
            menuBtn.setAttribute("aria-expanded", "false");
        }

    });
}

// LOGOUT
if (logoutBtn) {

    logoutBtn.addEventListener("click", async function() {

        try {
            logoutBtn.disabled = true;
            logoutBtn.textContent = "Logging out...";

            await signOut(auth);

            localStorage.removeItem("gtProfileCompleted");

            window.location.replace("index.html");

        } catch (error) {
            console.error(error);
            alert("Logout failed!");

            logoutBtn.disabled = false;
            logoutBtn.textContent = "Logout";
        }

    });

}

/* ============================================================
   01. FIREBASE CONNECTION
============================================================ */

const app = getApps().length ? getApp() : null;

if (!app) {
    throw new Error(
        "Firebase initialize nahi hua. script.js pehle load hona chahiye."
    );
}

const auth = getAuth(app);
const database = getDatabase(app);

let gtEditSelectedAvatar = "";


/* ============================================================
   02. HELPERS
============================================================ */

function getValue(id) {
    return document.getElementById(id)?.value.trim() || "";
}

function getSelectedAvatar() {

    const selected = document.querySelector(
        ".gt-avatar-option.selected, .gt-avatar-option.active"
    );

    return selected?.dataset.avatar || "";
}

function getSelectedGames() {

    return [...document.querySelectorAll(
        ".gt-game-option.selected, .gt-game-option.active"
    )]
        .map(element => element.dataset.game)
        .filter(Boolean);
}

function closeSetupPopup() {

    const popup = document.getElementById("profileSetupPopup");

    if (popup) {
        popup.style.display = "none";
        popup.classList.remove("active", "show");
    }
}

function waitForUser() {

    if (auth.currentUser) {
        return Promise.resolve(auth.currentUser);
    }

    return new Promise(resolve => {

        const unsubscribe = onAuthStateChanged(auth, user => {
            unsubscribe();
            resolve(user);
        });

    });
}


/* ============================================================
   03. CREATE USER PROFILE
============================================================ */

async function saveGTProfile() {

    const button = document.getElementById("completeProfileBtn");

    try {

        const user = await waitForUser();

        if (!user) {
            alert("Please login first!");
            return;
        }

        const firstName = getValue("gtFirstName");
        const lastName = getValue("gtLastName");
        const inGameName = getValue("gtIGN");
        const dateOfBirth = getValue("gtDOB");
        const avatar = getSelectedAvatar();
        const games = getSelectedGames();

        if (!firstName || !lastName || !inGameName || !dateOfBirth) {
            alert("Please fill all profile details!");
            return;
        }

        if (!avatar) {
            alert("Please select a profile avatar!");
            return;
        }

        if (!games.length) {
            alert("Please select at least one game!");
            return;
        }

        if (new Date(dateOfBirth + "T00:00:00") > new Date()) {
            alert("Date of birth cannot be in the future!");
            return;
        }

        if (button) button.disabled = true;

        const profileRef = ref(
            database,
            `users/${user.uid}/profile`
        );

        const oldSnapshot = await get(profileRef);
        const oldProfile = oldSnapshot.exists()
            ? oldSnapshot.val()
            : {};

        const fullName = `${firstName} ${lastName}`.trim();

        const profileData = {

            uid: user.uid,
            email: user.email || "",

            firstName,
            lastName,
            fullName,

            inGameName,
            dateOfBirth,
            avatar,
            games,

            bio: oldProfile.bio || "",

            profileCompleted: true,

            createdAt: oldProfile.createdAt || Date.now(),
            updatedAt: Date.now()

        };

        await set(profileRef, profileData);

        await updateProfile(user, {
            displayName: fullName,
            photoURL: avatar
        });

        localStorage.setItem("gtProfileCompleted", "true");

        closeSetupPopup();

        alert("Profile successfully created!");

        window.location.href = "profile.html";

    } catch (error) {

        console.error("Profile save error:", error);
        alert("Profile save nahi hua. Please try again.");

    } finally {

        if (button) button.disabled = false;

    }
}


/* ============================================================
   04. COMPLETE PROFILE BUTTON
============================================================ */

document.addEventListener("click", function(event) {

    const button = event.target.closest("#completeProfileBtn");

    if (!button) return;

    event.preventDefault();
    event.stopImmediatePropagation();

    saveGTProfile();

}, true);


/* ============================================================
   05. OPEN EDIT PROFILE
============================================================ */

async function openGTEditProfile() {

    const user = await waitForUser();

    if (!user) {
        alert("Please login first!");
        return;
    }

    const dialog = document.getElementById("editProfileDialog");

    if (!dialog) {
        alert("Edit Profile popup HTML nahi mila!");
        return;
    }

    try {

        const profileRef = ref(
            database,
            `users/${user.uid}/profile`
        );

        const snapshot = await get(profileRef);

        if (!snapshot.exists()) {
            alert("Profile data not found!");
            return;
        }

        const profile = snapshot.val();

        document.getElementById("editTeamName").value =
            profile.fullName || "";

        document.getElementById("editHandle").value =
            profile.inGameName || "";

        document.getElementById("editBio").value =
            profile.bio || "";

        gtEditSelectedAvatar = profile.avatar || "";

        // HIGHLIGHT CURRENT AVATAR

        document.querySelectorAll(".edit-avatar-option").forEach(button => {

            button.classList.toggle(
                "selected",
                button.dataset.avatar === gtEditSelectedAvatar
            );

        });

        dialog.showModal();

    } catch (error) {

        console.error("Edit profile loading error:", error);
        alert("Profile load nahi hua!");

    }

}


/* ============================================================
   06. EDIT BUTTON CLICK
============================================================ */

document.addEventListener("click", function(event) {

    const button = event.target.closest("#editProfile");

    if (!button) return;

    event.preventDefault();

    openGTEditProfile();

});


/* ============================================================
   07. AVATAR SELECTION
============================================================ */

document.addEventListener("click", function(event) {

    const button = event.target.closest(".edit-avatar-option");

    if (!button) return;

    gtEditSelectedAvatar = button.dataset.avatar;

    document.querySelectorAll(".edit-avatar-option").forEach(item => {
        item.classList.remove("selected");
    });

    button.classList.add("selected");

});


/* ============================================================
   08. SAVE EDITED PROFILE
============================================================ */

document.getElementById("editProfileForm")?.addEventListener(
    "submit",
    async function(event) {

        event.preventDefault();

        const user = await waitForUser();

        if (!user) {
            alert("Please login first!");
            return;
        }

        const fullName = getValue("editTeamName");
        const inGameName = getValue("editHandle");
        const bio = getValue("editBio");

        if (!fullName || !inGameName) {
            alert("Name aur Handle required hain!");
            return;
        }

        if (!gtEditSelectedAvatar) {
            alert("Please select an avatar!");
            return;
        }

        const nameParts = fullName.split(/\s+/);

        const firstName = nameParts.shift();
        const lastName = nameParts.join(" ");

        const saveButton = this.querySelector(
            'button[type="submit"]'
        );

        if (saveButton) {
            saveButton.disabled = true;
            saveButton.textContent = "Saving...";
        }

        try {

            const profileRef = ref(
                database,
                `users/${user.uid}/profile`
            );

            // UPDATE FIREBASE DATABASE

            await update(profileRef, {

                firstName,
                lastName,
                fullName,

                inGameName,
                bio,

                avatar: gtEditSelectedAvatar,

                updatedAt: Date.now()

            });

            // UPDATE FIREBASE AUTH PROFILE

            await updateProfile(user, {
                displayName: fullName,
                photoURL: gtEditSelectedAvatar
            });

            // UPDATE PROFILE PAGE IMMEDIATELY

            const avatarElement =
                document.getElementById("profileAvatar");

            const nameElement =
                document.getElementById("profileName");

            const handleElement =
                document.getElementById("profileHandle");

            const bioElement =
                document.getElementById("profileBio");

            if (avatarElement) {
                avatarElement.src = gtEditSelectedAvatar;
            }

            if (nameElement) {
                nameElement.textContent = fullName;
            }

            if (handleElement) {
                handleElement.textContent = "@" + inGameName;
            }

            if (bioElement) {
                bioElement.textContent = bio || "No bio yet.";
            }

            // CLOSE POPUP

            document.getElementById("editProfileDialog").close();

            alert("Profile updated successfully!");

        } catch (error) {

            console.error("Profile update error:", error);

            alert("Profile update failed! Please try again.");

        } finally {

            if (saveButton) {
                saveButton.disabled = false;
                saveButton.textContent = "Save Changes";
            }

        }

    }
);

/* ============================================================
   09. LOAD PROFILE DATA FROM FIREBASE
============================================================ */

onAuthStateChanged(auth, async (user) => {

    if (!user) {
        window.location.replace("index.html");
        return;
    }

    try {

        const profileRef = ref(
            database,
            `users/${user.uid}/profile`
        );

        const snapshot = await get(profileRef);

        if (!snapshot.exists()) {
            console.error("Firebase profile data not found!");
            return;
        }

        const profile = snapshot.val();

        const avatarElement = document.getElementById("profileAvatar");
        const nameElement = document.getElementById("profileName");
        const handleElement = document.getElementById("profileHandle");
        const bioElement = document.getElementById("profileBio");

        if (avatarElement) {
            avatarElement.src = profile.avatar || "";
        }

        if (nameElement) {
            nameElement.textContent = profile.fullName || "";
        }

        if (handleElement) {
            handleElement.textContent = "@" + (profile.inGameName || "");
        }

        if (bioElement) {
            bioElement.textContent = profile.bio || "No bio yet.";
        }

    } catch (error) {

        console.error("Firebase profile loading error:", error);

    }

});


/* ==========================================
   GT PROFILE - SLIDING TAB NAVIGATION
   Existing Firebase code untouched
========================================== */

(() => {

    const tabs = document.querySelectorAll(".profile-tab");
    const panels = document.querySelectorAll(".profile-panel");

    if (!tabs.length || !panels.length) return;

    let currentIndex = 0;
    let isAnimating = false;

    function showProfileTab(nextIndex) {

        if (nextIndex === currentIndex || isAnimating) return;

        const currentTab = tabs[currentIndex];
        const nextTab = tabs[nextIndex];

        const currentPanel = document.querySelector(
            `[data-panel="${currentTab.dataset.tab}"]`
        );

        const nextPanel = document.querySelector(
            `[data-panel="${nextTab.dataset.tab}"]`
        );

        if (!currentPanel || !nextPanel) return;

        isAnimating = true;

        const direction = nextIndex > currentIndex
            ? "forward"
            : "backward";

        // Update active tab
        tabs.forEach(tab => {
            tab.classList.remove("active");
            tab.setAttribute("aria-selected", "false");
        });

        nextTab.classList.add("active");
        nextTab.setAttribute("aria-selected", "true");

        // Prepare incoming panel
        nextPanel.hidden = false;

        currentPanel.classList.remove(
            "slide-in-left",
            "slide-in-right",
            "slide-out-left",
            "slide-out-right"
        );

        nextPanel.classList.remove(
            "slide-in-left",
            "slide-in-right",
            "slide-out-left",
            "slide-out-right"
        );

        // Force animation restart
        void nextPanel.offsetWidth;

        if (direction === "forward") {
            currentPanel.classList.add("slide-out-left");
            nextPanel.classList.add("slide-in-right");
        } else {
            currentPanel.classList.add("slide-out-right");
            nextPanel.classList.add("slide-in-left");
        }

        currentIndex = nextIndex;

        const finishAnimation = () => {

            currentPanel.hidden = true;

            currentPanel.classList.remove(
                "slide-out-left",
                "slide-out-right"
            );

            nextPanel.classList.remove(
                "slide-in-left",
                "slide-in-right"
            );

            isAnimating = false;

        };

        nextPanel.addEventListener(
            "animationend",
            finishAnimation,
            { once: true }
        );

        // Fallback
        setTimeout(() => {
            if (isAnimating) finishAnimation();
        }, 450);

    }

    // Tab click
    tabs.forEach((tab, index) => {

        tab.addEventListener("click", () => {
            showProfileTab(index);
        });

    });

    // Initial Home tab
    tabs.forEach((tab, index) => {

        const isHome = index === 0;

        tab.classList.toggle("active", isHome);

        tab.setAttribute(
            "aria-selected",
            String(isHome)
        );

    });

    panels.forEach((panel, index) => {
        panel.hidden = index !== 0;
    });

})();




/* ==========================================
   GT ESPORTS - CREATE TEAM SYSTEM
   FIREBASE REALTIME DATABASE
========================================== */

const createTeamDialog = document.getElementById("addMemberDialog");
const createTeamForm = document.getElementById("addMemberForm");
const teamPlayerFields = document.getElementById("teamPlayerFields");
const createTeamButton = document.getElementById("createTeamBtn");
const teamContainer = document.getElementById("profileMembers");

const teamRoles = [
    "Sniper",
    "Primary",
    "Secondary",
    "Nader"
];

// Generate player fields
function renderTeamPlayerFields() {

    if (!teamPlayerFields) return;

    teamPlayerFields.innerHTML = "";

    for (let i = 1; i <= 5; i++) {

        const optional = i === 5;

        const playerBox = document.createElement("div");
        playerBox.className = "gt-player-field";

        playerBox.innerHTML = `
            <div class="gt-player-field-title">
                Player ${i}
                ${optional ? '<span>Optional</span>' : '<span>Required</span>'}
            </div>

            <input
                type="text"
                class="gt-player-ign"
                data-player="${i}"
                maxlength="30"
                placeholder="Player ${i} In-Game Name"
                ${optional ? "" : "required"}
            >

            <select
                class="gt-player-role"
                data-player="${i}"
                ${optional ? "" : "required"}
            >
                <option value="">Select Role</option>
                ${teamRoles.map(role =>
                    `<option value="${role}">${role}</option>`
                ).join("")}
            </select>
        `;

        teamPlayerFields.appendChild(playerBox);
    }
}

renderTeamPlayerFields();

// Open Create Team popup
document.getElementById("addTeamMember")?.addEventListener(
    "click",
    () => {

        createTeamForm.reset();

        renderTeamPlayerFields();

        if (createTeamDialog && !createTeamDialog.open) {
            createTeamDialog.showModal();
        }

    }
);



// Animated popup close
function closeCreateTeamPopup() {

    if (!createTeamDialog?.open) return;

    createTeamDialog.classList.add("gt-closing");

    setTimeout(() => {
        createTeamDialog.close();
        createTeamDialog.classList.remove("gt-closing");
    }, 220);
}

createTeamDialog?.querySelectorAll("[data-profile-close]").forEach(button => {

    button.addEventListener("click", closeCreateTeamPopup);

});



// Create team
createTeamForm?.addEventListener("submit", async function(event) {

    event.preventDefault();

    const user = await waitForUser();

    if (!user) {
        alert("Please login first!");
        return;
    }

    const game = getValue("teamGame");
    const teamName = getValue("teamName");

    const players = [];

    for (let i = 1; i <= 5; i++) {

        const ign = teamPlayerFields.querySelector(
            `.gt-player-ign[data-player="${i}"]`
        )?.value.trim() || "";

        const role = teamPlayerFields.querySelector(
            `.gt-player-role[data-player="${i}"]`
        )?.value || "";

        if (i <= 4 && (!ign || !role)) {
            alert(`Player ${i}: IGN aur Role dono required hain.`);
            return;
        }

        if (i === 5 && (ign || role) && (!ign || !role)) {
            alert("Optional Player 5 ke liye IGN aur Role dono bharo.");
            return;
        }

        if (ign && role) {
            players.push({ ign, role });
        }
    }

    if (!game || !teamName) {
        alert("Game aur Team Name required hain.");
        return;
    }

    createTeamButton.disabled = true;
    createTeamButton.textContent = "Creating...";

    try {

        const teamData = {
            teamName,
            game,
            players,
            ownerUid: user.uid,
            createdAt: Date.now(),
            updatedAt: Date.now()
        };

        await set(
            ref(database, `users/${user.uid}/team`),
            teamData
        );

        createTeamDialog.close();

        renderCreatedTeam(teamData);

        alert("Team successfully created!");

    } catch (error) {

        console.error("Team creation error:", error);
        alert("Team create nahi hui. Please try again.");

    } finally {

        createTeamButton.disabled = false;
        createTeamButton.textContent = "Create Team";

    }

});

// Render premium team card
function renderCreatedTeam(team) {

    if (!teamContainer) return;

    teamContainer.replaceChildren();

    const card = document.createElement("div");
    card.className = "gt-team-card";

    const top = document.createElement("div");
    top.className = "gt-team-card-top";

    const game = document.createElement("span");
    game.className = "gt-team-game";
    game.textContent = team.game;

    const status = document.createElement("span");
    status.className = "gt-team-status";
    status.textContent = "TEAM CREATED";

    top.append(game, status);

    const name = document.createElement("h3");
    name.className = "gt-team-name";
    name.textContent = team.teamName;

    const divider = document.createElement("div");
    divider.className = "gt-team-divider";

    const playerTitle = document.createElement("h4");
    playerTitle.className = "gt-team-players-title";
    playerTitle.textContent = "TEAM ROSTER";

    const roster = document.createElement("div");
    roster.className = "gt-team-roster";

    team.players.forEach((player, index) => {

        const playerRow = document.createElement("div");
        playerRow.className = "gt-team-player";

        const number = document.createElement("span");
        number.className = "gt-player-number";
        number.textContent = String(index + 1).padStart(2, "0");

        const details = document.createElement("div");
        details.className = "gt-player-details";

        const ign = document.createElement("strong");
        ign.textContent = player.ign;

        const role = document.createElement("small");
        role.textContent = player.role;

        details.append(ign, role);
        playerRow.append(number, details);
        roster.appendChild(playerRow);

    });

    const footer = document.createElement("div");
    footer.className = "gt-team-card-footer";
    footer.textContent = `${team.players.length} / 5 PLAYERS`;

    card.append(top, name, divider, playerTitle, roster, footer);

    teamContainer.appendChild(card);
}

// Load saved team from Firebase
async function loadCreatedTeam(user) {

    if (!teamContainer || !user) return;

    try {

        const snapshot = await get(
            ref(database, `users/${user.uid}/team`)
        );

        if (snapshot.exists()) {
            renderCreatedTeam(snapshot.val());
        }

    } catch (error) {

        console.error("Team loading error:", error);

    }
}

// Load team after login
onAuthStateChanged(auth, user => {

    if (user) {
        loadCreatedTeam(user);
    }

});
