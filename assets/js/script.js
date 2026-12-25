
/* ============================================================
   GRIND TREAGER ESPORTS
   COMPLETE JAVASCRIPT
   FIREBASE AUTH + USER PROFILE CREATION SYSTEM
   VERSION: PROFILE ONBOARDING
============================================================ */


/* ============================================================
   01. GLOBAL VARIABLES
============================================================ */

let gtSelectedAvatar = "";
let gtSelectedGames = [];
let gtCurrentProfile = null;
let isLoggedIn = false;
let gtProfileChecking = false;


/* ============================================================
   02. HELPER FUNCTION
============================================================ */

const getElement = (id) => document.getElementById(id);


/* ============================================================
   03. FIREBASE IMPORTS
============================================================ */

import {
    initializeApp,
    getApps,
    getApp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";

import {
    getAuth,
    GoogleAuthProvider,
    signInWithPopup,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    sendPasswordResetEmail,
    updateProfile,
    signOut,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

import {
    getDatabase,
    ref,
    set,
    get,
    update
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";


/* ============================================================
   04. CONTACT POPUP
============================================================ */

function openContact(){

    const popup = getElement("contactPopup");

    if(popup){
        popup.classList.add("show");
    }

}

function closeContact(){

    const popup = getElement("contactPopup");

    if(popup){
        popup.classList.remove("show");
    }

}


/* ============================================================
   05. NOTIFICATION POPUP
============================================================ */

function openNotification(){

    const popup = getElement("notificationPopup");

    if(popup){
        popup.style.display = "flex";
    }

}

function closeNotification(){

    const popup = getElement("notificationPopup");

    if(popup){
        popup.style.display = "none";
    }

}


/* ============================================================
   06. FIREBASE CONFIGURATION
============================================================ */

const firebaseConfig = {

    apiKey: "AIzaSyAxxvbQlbvqtedhoicrijzAlljIjKeejWw",

    authDomain: "grind-treager.firebaseapp.com",

    databaseURL: "https://grind-treager-default-rtdb.firebaseio.com",

    projectId: "grind-treager",

    storageBucket: "grind-treager.firebasestorage.app",

    messagingSenderId: "236334920342",

    appId: "1:236334920342:web:5ae959f81b41541f5608b7",

    measurementId: "G-E3Z2MS2JVQ"

};


/* ============================================================
   07. INITIALIZE FIREBASE
============================================================ */

const app = getApps().length
    ? getApp()
    : initializeApp(firebaseConfig);

const auth = getAuth(app);

const provider = new GoogleAuthProvider();

const database = getDatabase(app);


/* ============================================================
   08. HELPER - CLOSE MORE MENU
============================================================ */

function closeMoreMenu(){

    if(window.GTAnimations &&
       typeof window.GTAnimations.closeMenu === "function"){

        window.GTAnimations.closeMenu();

    }

}


/* ============================================================
   09. LOGIN REDIRECT HANDLER
============================================================ */

function handleLoginRedirect(){

    if(localStorage.getItem("gtProfileCompleted") !== "true"){
        return;
    }

    const redirect =
    localStorage.getItem("redirectAfterLogin");

    if(redirect){

        localStorage.removeItem("redirectAfterLogin");

        window.location.href = redirect;

    }

}


/* ============================================================
   10. SAVE USER INFORMATION
============================================================ */

function saveUserData(user){

    if(!user) return;

    localStorage.setItem(
        "gtUser",
        user.email || ""
    );

    localStorage.setItem(
        "gtName",
        user.displayName || "GT Player"
    );

    localStorage.setItem(
        "gtPhoto",
        user.photoURL || ""
    );

    localStorage.setItem(
        "gtUid",
        user.uid || ""
    );

}


/* ============================================================
   11. GOOGLE LOGIN
============================================================ */

const googleLoginBtn = getElement("googleLoginBtn");

if(googleLoginBtn){

    googleLoginBtn.addEventListener("click", async function(){

        try{

            const result =
            await signInWithPopup(auth,provider);

            saveUserData(result.user);

            closeLoginPopup();

            // Auth state listener checks profile.

        }

        catch(error){

            console.error("Google Login Error:",error);

            alert(error.message);

        }

    });

}


/* ============================================================
   12. EMAIL LOGIN
============================================================ */

const emailLoginBtn = getElement("emailLoginBtn");

if(emailLoginBtn){

    emailLoginBtn.addEventListener("click", async function(){

        const emailInput = getElement("loginEmail");

        const passwordInput = getElement("loginPassword");

        const email = emailInput
            ? emailInput.value.trim()
            : "";

        const password = passwordInput
            ? passwordInput.value
            : "";

        if(!email || !password){

            alert("Please enter email and password.");

            return;

        }

        try{

            const result =
            await signInWithEmailAndPassword(
                auth,
                email,
                password
            );

            saveUserData(result.user);

            closeLoginPopup();

        }

        catch(error){

            console.error("Email Login Error:",error);

            alert(error.message);

        }

    });

}


/* ============================================================
   13. CREATE ACCOUNT
============================================================ */

const createAccountBtn =
getElement("createAccountBtn");

if(createAccountBtn){

    createAccountBtn.addEventListener("click",async function(){

        const nameInput = getElement("signupName");

        const emailInput = getElement("signupEmail");

        const passwordInput = getElement("signupPassword");

        const name = nameInput
            ? nameInput.value.trim()
            : "";

        const email = emailInput
            ? emailInput.value.trim()
            : "";

        const password = passwordInput
            ? passwordInput.value
            : "";

        if(!name || !email || !password){

            alert("Please fill all fields.");

            return;

        }

        if(password.length < 6){

            alert("Password must contain at least 6 characters.");

            return;

        }

        try{

            const userCredential =
            await createUserWithEmailAndPassword(
                auth,
                email,
                password
            );

            await updateProfile(userCredential.user,{

                displayName:name

            });

            saveUserData(userCredential.user);

            closeLoginPopup();

        }

        catch(error){

            console.error("Signup Error:",error);

            alert(error.message);

        }

    });

}


/* ============================================================
   14. FORGOT PASSWORD
============================================================ */

const forgotPasswordBtn =
getElement("forgotPasswordBtn");

if(forgotPasswordBtn){

    forgotPasswordBtn.addEventListener("click",async function(){

        const emailInput = getElement("resetEmail");

        const email = emailInput
            ? emailInput.value.trim()
            : "";

        if(!email){

            alert("Please enter your registered email.");

            return;

        }

        try{

            await sendPasswordResetEmail(auth,email);

            alert("Password Reset Link Sent ✅");

        }

        catch(error){

            console.error("Password Reset Error:",error);

            alert(error.message);

        }

    });

}


/* ============================================================
   15. PROFILE INFORMATION UPDATE
============================================================ */


function updateProfileInformation(user){

    if(!user) return;

    const profile = gtCurrentProfile || {};

    // PLAYER NAME
    const profileName = getElement("profileName");

    if(profileName){
        profileName.textContent =
            profile.fullName ||
            user.displayName ||
            "GT Player";
    }

    // PROFILE AVATAR
    const avatar = profile.avatar || user.photoURL || "default-avatar.png";

    const profileAvatar = getElement("profileAvatar");

    if(profileAvatar){
        profileAvatar.src = avatar;

        profileAvatar.onerror = function(){
            this.onerror = null;
            this.src = "default-avatar.png";
        };
    }

    // OLD PROFILE IMAGE SUPPORT
    const profilePhoto = getElement("profilePhoto");

    if(profilePhoto){
        profilePhoto.src = avatar;
    }

    // GAMING HANDLE
    const profileHandle = getElement("profileHandle");

    if(profileHandle){
        profileHandle.textContent =
            profile.inGameName
                ? "@" + profile.inGameName
                : "@NoHandle";
    }

    // EMAIL
    const profileEmail = getElement("profileEmail");

    if(profileEmail){
        profileEmail.textContent = user.email || "";
    }

    // PLAYER UID
    const profileUID = getElement("profileUID");

    if(profileUID){
        profileUID.textContent = user.uid;
    }

    // SELECTED GAMES
    const games = Array.isArray(profile.games)
        ? profile.games
        : [];

    const gamesContainer = getElement("profileGamesList");

    if(gamesContainer){
        gamesContainer.innerHTML = games.length
            ? games.map(game =>
                `<div class="profile-empty">${escapeProfileText(game)}</div>`
              ).join("")
            : '<div class="profile-empty">No games selected.</div>';
    }

    // HOME GAME PROFILES
    const gameProfilesList = getElement("gameProfilesList");

    if(gameProfilesList){
        gameProfilesList.innerHTML = games.length
            ? games.map(game =>
                `<div class="profile-empty">${escapeProfileText(game)}</div>`
              ).join("")
            : '<div class="profile-empty">No games selected.</div>';
    }
}

function escapeProfileText(value){

    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);

}



/* ============================================================
   16. PROFILE DATABASE CHECK
============================================================ */

async function checkGTProfile(user){

    if(!user) return false;

    try{

        const profileRef = ref(
            database,
            "users/" + user.uid + "/profile"
        );

        const snapshot = await get(profileRef);

        if(snapshot.exists()){

            const data = snapshot.val();

            if(data.profileCompleted === true){

                gtCurrentProfile = data;

                localStorage.setItem(
                    "gtProfileCompleted",
                    "true"
                );

                updateProfileInformation(user);

                closeProfileSetup();

                handleLoginRedirect();

                return true;

            }

        }

        gtCurrentProfile = null;

        localStorage.setItem(
            "gtProfileCompleted",
            "false"
        );

        openProfileSetup();

        return false;

    }

    catch(error){

        console.error("Profile Check Error:",error);

        alert(
            "Unable to check your profile. Please check your internet connection and Firebase Database Rules."
        );

        return false;

    }

}


/* ============================================================
   17. FIREBASE AUTH STATE
============================================================ */


const ADMIN_EMAILS = [
    "kazigaminghelpline@gmail.com",
    "gtdev.apps.india@gmail.com"
];

const adminBtn = document.getElementById("adminBtn");

onAuthStateChanged(auth, async (user)=>{

    if(adminBtn){
        const email = (user?.email || "").trim().toLowerCase();
if(ADMIN_EMAILS.includes(email)){
    adminBtn.hidden = false;
    adminBtn.style.removeProperty("display");
}else{
    adminBtn.hidden = true;
    adminBtn.style.setProperty("display","none","important");
}
    }

    if(user){

        isLoggedIn = true;

        saveUserData(user);

        gtProfileChecking = true;

        await checkGTProfile(user);

        gtProfileChecking = false;

    }

    else{

        isLoggedIn = false;

        gtCurrentProfile = null;

        gtProfileChecking = false;

        localStorage.removeItem("gtUser");

        localStorage.removeItem("gtName");

        localStorage.removeItem("gtPhoto");

        localStorage.removeItem("gtUid");

        localStorage.removeItem("gtProfileCompleted");

        const profileName = getElement("profileName");

        const profilePhoto = getElement("profilePhoto");

        const profileEmail = getElement("profileEmail");

        const profileUID = getElement("profileUID");


        if(profileName){

            profileName.innerText = "Guest User";

        }

        if(profilePhoto){

            profilePhoto.src = "default-avatar.png";

        }

        if(profileEmail){

            profileEmail.innerText = "Not logged in";

        }

        if(profileUID){

            profileUID.innerText = "Not available";

        }

        closeUserProfile();

        closeProfileSetup();

    }

});


/* ============================================================
   18. LOGOUT
   FUNCTION RETAINED - NO LOGOUT BUTTON ADDED TO PROFILE HTML
============================================================ */

async function logout(){

    try{

        await signOut(auth);

        isLoggedIn = false;

        localStorage.removeItem("gtUser");

        localStorage.removeItem("gtName");

        localStorage.removeItem("gtPhoto");

        localStorage.removeItem("gtUid");

        localStorage.removeItem("gtProfileCompleted");

        closeMoreMenu();

        closeUserProfile();

        closeLoginPopup();

        alert("Logout Successful ✅");

    }

    catch(error){

        console.error("Logout Error:",error);

        alert(error.message);

    }

}


/* ============================================================
   19. LOGIN POPUP
============================================================ */

function openLoginPopup(){

    const popup = getElement("loginPopup");

    if(popup){

        popup.style.display = "flex";

    }

}

function closeLoginPopup(){

    const popup = getElement("loginPopup");

    if(popup){

        popup.style.display = "none";

    }

}


/* ============================================================
   20. LOGIN FORM MANAGEMENT
============================================================ */

function hideAllForms(){

    const login = getElement("loginForm");

    const signup = getElement("signupForm");

    const forgot = getElement("forgotForm");

    if(login) login.style.display = "none";

    if(signup) signup.style.display = "none";

    if(forgot) forgot.style.display = "none";

}


function showLoginForm(){

    hideAllForms();

    const form = getElement("loginForm");

    if(form){

        form.style.display = "block";

    }

}


function showSignupForm(){

    hideAllForms();

    const form = getElement("signupForm");

    if(form){

        form.style.display = "block";

    }

}


function showForgotForm(){

    hideAllForms();

    const form = getElement("forgotForm");

    if(form){

        form.style.display = "block";

    }

}


/* ============================================================
   21. EMAIL LOGIN TOGGLE
============================================================ */

function toggleEmailLogin(){

    const box = getElement("emailLoginBox");

    if(!box) return;

    if(box.style.display === "block"){

        box.style.display = "none";

    }

    else{

        box.style.display = "block";

    }

}


/* ============================================================
   22. PROFILE POPUP OPEN
============================================================ */


function openProfile() {
    const user = auth.currentUser;

    // User logged out hai to seedha Login popup kholo
    if (!user) {
        openLoginPopup();
        return;
    }

    // Logged-in user ke liye profile page
    const popup = document.getElementById("userProfilePopup");

    if (!popup) {
        window.location.href = "profile.html";
        return;
    }

    if (gtProfileChecking) return;

    if (localStorage.getItem("gtProfileCompleted") !== "true") {
        openProfileSetup();
        return;
    }

    updateProfileInformation(user);
    popup.style.display = "flex";
    popup.classList.add("show");
    document.body.style.overflow = "hidden";
}



function closeUserProfile(){

    const popup = getElement("userProfilePopup");

    if(popup){

        popup.classList.remove("show");

        popup.style.display = "none";

        document.body.style.overflow = "";

    }

}


/* ============================================================
   23. PROFILE SETUP - OPEN
============================================================ */

function openProfileSetup(){

    const popup = getElement("profileSetupPopup");

    if(!popup){

        console.error("Profile Setup HTML not found!");

        return;

    }

    closeUserProfile();

    popup.style.display = "flex";

    popup.classList.add("show");

    document.body.style.overflow = "hidden";

    showProfileStep(1);

}


function closeProfileSetup(){

    const popup = getElement("profileSetupPopup");

    if(popup){

        popup.classList.remove("show");

        popup.style.display = "none";

        document.body.style.overflow = "";

    }

}


/* ============================================================
   24. PROFILE SETUP - STEP MANAGEMENT
============================================================ */

function showProfileStep(step){

    const step1 = getElement("profileStep1");

    const step2 = getElement("profileStep2");

    if(step1){

        step1.style.display =
        step === 1 ? "block" : "none";

    }

    if(step2){

        step2.style.display =
        step === 2 ? "block" : "none";

    }

}


function nextProfileStep(){

    const firstName = getElement("setupFirstName");

    const lastName = getElement("setupLastName");

    const gameName = getElement("setupGameName");

    const dob = getElement("setupDOB");


    if(!firstName || !lastName || !gameName || !dob){

        alert("Profile form HTML fields not found.");

        return;

    }


    if(
        !firstName.value.trim() ||
        !lastName.value.trim() ||
        !gameName.value.trim() ||
        !dob.value
    ){

        alert("Please fill all profile details.");

        return;

    }


    const selectedDate = new Date(dob.value);

    const today = new Date();

    if(
        Number.isNaN(selectedDate.getTime()) ||
        selectedDate > today
    ){

        alert("Please enter a valid date of birth.");

        return;

    }


    showProfileStep(2);

}


function backProfileStep(){

    showProfileStep(1);

}


/* ============================================================
   25. PROFILE AVATAR SELECTION
============================================================ */

function selectGTAvatar(avatar, element){

    if(!avatar){

        alert("Invalid avatar selection.");

        return;

    }

    gtSelectedAvatar = avatar;

    document.querySelectorAll("[data-avatar]").forEach(item=>{

        item.classList.remove("selected");

        item.classList.remove("active");

    });


    if(element){

        element.classList.add("selected");

        element.classList.add("active");

    }

    else{

        const selected = document.querySelector(
            `[data-avatar="${CSS.escape(avatar)}"]`
        );

        if(selected){

            selected.classList.add("selected");

            selected.classList.add("active");

        }

    }

}


/* ============================================================
   26. PROFILE GAME SELECTION
============================================================ */

function toggleGTGame(game, element){

    if(!game) return;

    if(gtSelectedGames.includes(game)){

        gtSelectedGames =
        gtSelectedGames.filter(item=>item !== game);

        if(element){

            element.classList.remove("selected");

            element.classList.remove("active");

        }

    }

    else{

        gtSelectedGames.push(game);

        if(element){

            element.classList.add("selected");

            element.classList.add("active");

        }

    }

}



/* =========================================
    FINAL GLOBAL FUNCTION EXPORT
========================================= */

Object.assign(window, {
    openProfile,
    openLoginPopup,
    closeLoginPopup,
    showLoginForm,
    showSignupForm,
    showForgotForm,
    openContact,
    closeContact,
    openNotification,
    closeNotification,
    closeUserProfile,
    openProfileSetup,
    closeProfileSetup,
    showProfileStep,
    nextProfileStep,
    backProfileStep,
    selectGTAvatar,
    toggleGTGame,
    logout
});

window.openProfile = openProfile;

document.addEventListener("DOMContentLoaded", function () {

  const copyright = document.querySelector(".footer-copy");

  if (copyright) {
    copyright.textContent =
      "© " + new Date().getFullYear() + " GT ESPORTS INDIA";
  }

});

/* ============================================================
   27. PROFILE SETUP - RESTORE SELECTIONS
============================================================ */
