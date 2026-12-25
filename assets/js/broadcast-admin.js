
/* =========================================
   GT ESPORTS INDIA
   BROADCAST ADMIN - CLOUDINARY + FIREBASE
========================================= */

document.addEventListener("DOMContentLoaded", async () => {

  const $ = id => document.getElementById(id);

  // =====================================
  // FIREBASE CONFIG
  // =====================================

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

  if (!window.firebase) {
    alert("Firebase SDK load nahi hua. Internet aur Firebase scripts check karo.");
    return;
  }

  try {
    if (!firebase.apps.length) {
      firebase.initializeApp(firebaseConfig);
    }
  } catch (error) {
    console.error("Firebase initialization error:", error);
    alert("Firebase initialize nahi hua: " + error.message);
    return;
  }

  const db = firebase.database();

  const settingsRef = db.ref("broadcast/settings");
  const mediaRef = db.ref("broadcast/media");

  // =====================================
  // CLOUDINARY CONFIG
  // =====================================

  const CLOUDINARY_CLOUD_NAME = "l6fzyozl";
  const CLOUDINARY_UPLOAD_PRESET = "GT BROTCAST";

  // =====================================
  // PRELOADED MEDIA PATHS
  // =====================================

  const presetScreens = {
    starting: {
    name: "Stream Starting",
    video: "assets/broadcast/starting.mp4",
    type: "video"
  },
  
  highlights: {
    name: "Tournament Highlights",
    video: "assets/broadcast/highlights.mp4",
    type: "video"
  },

  "team-showcase": {
    name: "Team Showcase",
    video: "assets/broadcast/team-showcase.mp4",
    type: "video"
  },

  "sponsor-showcase": {
    name: "Sponsor Showcase",
    video: "assets/broadcast/sponsor-showcase.mp4",
    type: "video"
  }
};

  // =====================================
  // STATE
  // =====================================

  let selectedScreen = "youtube";
  let isPublishing = false;

  let mediaLibrary = {
    starting: null,
    ending: null
  };

  const screenNames = {
    youtube: "YouTube Live",
    "point-table": "Live Point Table",
    starting: "Stream Starting",
    ending: "Stream Ending",
    highlights: "Tournament Highlights",
    "team-showcase": "Team Showcase",
    "sponsor-showcase": "Sponsor Showcase"
  };

  const screenLabels = {
    youtube: "YOUTUBE LIVE",
    "point-table": "LIVE POINT TABLE",
    starting: "STREAM STARTING",
    ending: "STREAM ENDING",
    highlights: "TOURNAMENT HIGHLIGHTS",
    "team-showcase": "TEAM SHOWCASE",
    "sponsor-showcase": "SPONSOR SHOWCASE"
  };

  const views = {
    youtube: "mainYoutube",
    "point-table": "mainPointTable",
    starting: "mainStarting",
    ending: "mainEnding",
    highlights: "mainHighlights",
    "team-showcase": "mainTeamShowcase",
    "sponsor-showcase": "mainSponsorShowcase"
  };

  // =====================================
  // HELPERS
  // =====================================

  function showMessage(message) {
    alert(message);
  }

  function setButtonLoading(button, loading, normalText) {
    if (!button) return;

    button.disabled = loading;
    button.textContent = loading ? "PLEASE WAIT..." : normalText;
  }

  function validMedia(file) {
    return !!file && (
      file.type.startsWith("image/") ||
      file.type.startsWith("video/")
    );
  }

  function isVideo(media) {
    return !!(
      media &&
      media.type &&
      media.type.startsWith("video/")
    );
  }

  function updateStatus(status) {
    if ($("activeScreenStatus")) {
      $("activeScreenStatus").textContent = status;
    }

    if ($("selectedScreenLabel")) {
      $("selectedScreenLabel").textContent =
        screenLabels[selectedScreen];
    }

    if ($("activeScreenName")) {
      $("activeScreenName").textContent =
        screenNames[selectedScreen];
    }
  }

  // =====================================
  // SCREEN SELECTION
  // =====================================

  function pauseInactiveVideos(screen) {
    const videoIds = [
      "mainStartingVideo",
      "mainEndingVideo",
      "mainHighlightsVideo",
      "mainTeamVideo",
      "mainSponsorVideo"
    ];

    videoIds.forEach(id => {
      const video = $(id);

      if (
        video &&
        video.closest(".screen-view")?.id !== views[screen]
      ) {
        video.pause();
      }
    });
  }

  function updateCardSelection(screen) {
    document.querySelectorAll(".screen-card").forEach(card => {
      const active = card.dataset.screen === screen;

      card.classList.toggle("active", active);

      const status = card.querySelector(".card-check");

      if (status) {
        status.textContent = active ? "SELECTED" : "SELECT";
      }
    });
  }

  function selectScreen(screen) {
    if (!views[screen]) return;

    selectedScreen = screen;

    Object.values(views).forEach(id => {
      $(id)?.classList.remove("active");
    });

    $(views[screen])?.classList.add("active");

    updateCardSelection(screen);
    updateStatus("NOT PUBLISHED");

    pauseInactiveVideos(screen);
    refreshPreview(screen);
  }

  function refreshPreview(screen) {
    if (screen === "youtube") updateYoutubePreview();
    if (screen === "ending") updateMediaPreview("ending");

    if (presetScreens[screen]) {
      updatePresetPreview(screen);
    }
  }

  document.querySelectorAll(".screen-card").forEach(card => {
    card.addEventListener("click", () => {
      selectScreen(card.dataset.screen);
    });
  });

  // =====================================
  // YOUTUBE LIVE - PREVIEW
  // =====================================

  function getYoutubeEmbedUrl(value) {
    if (!value) return "";

    try {
      const url = new URL(value.trim());

      const host = url.hostname
        .toLowerCase()
        .replace(/^www\./, "");

      let videoId = "";

      if (host === "youtu.be") {
        videoId =
          url.pathname.split("/").filter(Boolean)[0] || "";

      } else if (
        host === "youtube.com" ||
        host === "m.youtube.com" ||
        host === "youtube-nocookie.com"
      ) {
        if (url.searchParams.get("v")) {
          videoId = url.searchParams.get("v");
        } else {
          const match = url.pathname.match(
            /\/(embed|live|shorts)\/([^/?]+)/
          );

          if (match) videoId = match[2];
        }
      }

      if (!/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
        return "";
      }

      return `https://www.youtube.com/embed/${videoId}?autoplay=0&mute=1&playsinline=1`;

    } catch (error) {
      console.error("YouTube URL error:", error);
      return "";
    }
  }

  function updateYoutubePreview() {
    const input = $("youtubeLiveUrl");
    const frame = $("mainYoutubeFrame");
    const placeholder = $("youtubeEmpty");

    if (!input || !frame) return false;

    const embedUrl = getYoutubeEmbedUrl(input.value);

    if (!embedUrl) {
      frame.src = "about:blank";

      if (placeholder) {
        placeholder.style.display = "flex";
      }

      return false;
    }

    frame.src = embedUrl;

    if (placeholder) {
      placeholder.style.display = "none";
    }

    return true;
  }

  if ($("loadYoutubeBtn")) {
    $("loadYoutubeBtn").addEventListener("click", () => {
      const input = $("youtubeLiveUrl");
      const url = input?.value.trim();

      if (!url || !getYoutubeEmbedUrl(url)) {
        showMessage("Valid YouTube Live URL enter karo.");
        return;
      }

      selectScreen("youtube");

      if (updateYoutubePreview()) {
        console.log(
          "YouTube Embed:",
          getYoutubeEmbedUrl(url)
        );

        showMessage("YouTube preview loading...");
      }
    });
  }

  // =====================================
  // CLOUDINARY MEDIA UPLOAD
  // STARTING / ENDING ONLY
  // =====================================

  async function uploadMedia(file, folder, displayName) {

    if (!validMedia(file)) {
      throw new Error("Invalid image or video file.");
    }

    const resourceType = file.type.startsWith("video/")
      ? "video"
      : "image";

    const uploadUrl =
      `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/${resourceType}/upload`;

    const formData = new FormData();

    formData.append("file", file);
    formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
    formData.append("folder", `gt-broadcast/${folder}`);

    const response = await fetch(uploadUrl, {
      method: "POST",
      body: formData
    });

    const result = await response.json();

    if (!response.ok) {
      console.error("Cloudinary upload error:", result);

      throw new Error(
        result.error?.message || "Cloudinary upload failed."
      );
    }

    return {
      name: displayName || file.name,
      fileName: file.name,
      url: result.secure_url,
      path: result.public_id,
      type: file.type,
      uploadedAt: Date.now()
    };
  }

  // =====================================
  // STARTING / ENDING MEDIA
  // =====================================

  async function saveScreenMedia(type) {
    const isStarting = type === "starting";

    const fileInput = $(
      isStarting ? "startingMedia" : "endingMedia"
    );

    const nameInput = $(
      isStarting ? "startingMediaName" : "endingMediaName"
    );

    const button = $(
      isStarting ? "saveStartingMedia" : "saveEndingMedia"
    );

    const file = fileInput?.files?.[0];

    if (!file || !validMedia(file)) {
      showMessage("Valid image ya video select karo.");
      return;
    }

    const normalText = isStarting
      ? "SAVE STARTING MEDIA"
      : "SAVE ENDING MEDIA";

    setButtonLoading(button, true, normalText);

    try {
      const media = await uploadMedia(
        file,
        type,
        nameInput?.value.trim() || file.name
      );

      mediaLibrary[type] = media;

      await mediaRef.child(type).set(media);

      updateMediaPreview(type);
      selectScreen(type);

      showMessage(
        `${isStarting ? "Starting" : "Ending"} media uploaded successfully.`
      );

    } catch (error) {
      console.error(error);

      showMessage(
        "Media upload failed: " + error.message
      );

    } finally {
      setButtonLoading(button, false, normalText);
    }
  }

  $("saveStartingMedia")?.addEventListener("click", () => {
    saveScreenMedia("starting");
  });

  $("saveEndingMedia")?.addEventListener("click", () => {
    saveScreenMedia("ending");
  });

  // =====================================
  // DISPLAY STARTING / ENDING PREVIEW
  // =====================================

  function displayMedia(media, type) {
    if (!media || !media.url) return;

    const starting = type === "starting";

    const video = $(
      starting ? "mainStartingVideo" : "mainEndingVideo"
    );

    const placeholder = $(
      starting ? "startingPlaceholder" : "endingPlaceholder"
    );

    if (!video) return;

    if (isVideo(media)) {
      video.src = media.url;
      video.style.display = "block";

      if (placeholder) {
        placeholder.style.display = "none";
        placeholder.style.backgroundImage = "none";
      }

    } else {
      video.pause();
      video.removeAttribute("src");
      video.style.display = "none";

      if (placeholder) {
        placeholder.style.display = "flex";

        placeholder.style.backgroundImage =
          `linear-gradient(rgba(5,4,10,.2),rgba(5,4,10,.2)),url("${media.url}")`;

        placeholder.style.backgroundSize = "contain";
        placeholder.style.backgroundPosition = "center";
        placeholder.style.backgroundRepeat = "no-repeat";

        const title = placeholder.querySelector("h2");
        const subtitle = placeholder.querySelector("p");

        if (title) {
          title.textContent = media.name || "UPLOADED MEDIA";
        }

        if (subtitle) {
          subtitle.textContent = "Uploaded media preview";
        }
      }
    }
  }

  function updateMediaPreview(type) {
    displayMedia(mediaLibrary[type], type);
  }

  // =====================================
  // PRELOADED MEDIA PREVIEW
  // =====================================

  
function updatePresetPreview(screen) {
  const config = presetScreens[screen];
  if (!config) return;

  const elements = {
    starting: {
  video: "mainStartingVideo",
  placeholder: "startingPlaceholder"
},
    highlights: {
      video: "mainHighlightsVideo",
      placeholder: "highlightsPlaceholder"
    },
    "team-showcase": {
      video: "mainTeamVideo",
      placeholder: "teamPlaceholder"
    },
    "sponsor-showcase": {
      video: "mainSponsorVideo",
      placeholder: "sponsorPlaceholder"
    }
  };

  const ids = elements[screen];
  if (!ids) return;

  const video = $(ids.video);
  const placeholder = $(ids.placeholder);

  if (!video) return;

  video.pause();
  video.removeAttribute("src");

  video.style.display = "block";
  video.controls = true;
  video.playsInline = true;
  video.preload = "auto";

  video.src = config.video;
  video.load();

  video.onloadeddata = () => {
    if (placeholder) placeholder.style.display = "none";
  };

  video.onerror = () => {
    console.error("Video loading error:", video.error);
    if (placeholder) placeholder.style.display = "flex";
  };
}

  // =====================================
  // GET PRELOADED MEDIA DATA
  // =====================================

  
function getPresetMedia(screen) {
  const config = presetScreens[screen];

  if (!config) return null;

  return {
    name: config.name,
    url: config.video,
    type: "video/mp4",
    source: "website-folder",
    videoUrl: config.video
  };
}


  // =====================================
  // LOAD MEDIA LIBRARY FROM FIREBASE
  // STARTING / ENDING ONLY
  // =====================================

  async function loadMediaLibrary() {
    try {
      const snapshot = await mediaRef.once("value");

      const data = snapshot.val() || {};

      mediaLibrary.starting = data.starting || null;
      mediaLibrary.ending = data.ending || null;

      updateMediaPreview("starting");
      updateMediaPreview("ending");

    } catch (error) {
      console.error(
        "Media library load failed:",
        error
      );
    }
  }

  // =====================================
  // POINT TABLE SETTINGS
  // =====================================

  $("loadPointTableBtn")?.addEventListener("click", () => {
    const tournament = $("tournamentSelect")?.value;
    const round = $("roundSelect")?.value;
    const group = $("groupSelect")?.value;

    if (!tournament || !round || !group) {
      showMessage(
        "Tournament, round aur group select karo."
      );

      return;
    }

    selectScreen("point-table");

    showMessage(
      "Point Table screen selected. Actual standings ke liye point table data connection zaroori hai."
    );
  });

  // =====================================
  // PUBLISH SCREEN TO FIREBASE
  // =====================================

  async function publishScreen() {
    if (isPublishing) return;

    isPublishing = true;

    const button = $("publishScreenBtn");

    setButtonLoading(
      button,
      true,
      "PUBLISH TO BROADCAST"
    );

    try {
      const settings = {
        screen: selectedScreen,
        screenName: screenNames[selectedScreen],
        updatedAt: firebase.database.ServerValue.TIMESTAMP
      };

      if (selectedScreen === "youtube") {
        const youtubeUrl = $("youtubeLiveUrl")?.value.trim();

        const embedUrl = getYoutubeEmbedUrl(youtubeUrl);

        if (!embedUrl) {
          throw new Error(
            "Valid YouTube Live URL enter karo."
          );
        }

        settings.youtubeUrl = youtubeUrl;
        settings.youtubeEmbedUrl = embedUrl;
      }

      if (selectedScreen === "ending") {
        if (!mediaLibrary.ending) {
          throw new Error(
            "Pehle Ending media upload karo."
          );
        }

        settings.media = mediaLibrary.ending;
      }

    if (presetScreens[selectedScreen]) {
  settings.media = getPresetMedia(selectedScreen);
  
  // Common start time for every viewer
  settings.playbackStartedAt =
    firebase.database.ServerValue.TIMESTAMP;
}

      if (selectedScreen === "point-table") {
        settings.tournament =
          $("tournamentSelect")?.value || "";

        settings.round =
          $("roundSelect")?.value || "";

        settings.group =
          $("groupSelect")?.value || "";

        if (
          !settings.tournament ||
          !settings.round ||
          !settings.group
        ) {
          throw new Error(
            "Tournament, round aur group select karo."
          );
        }
      }

      await settingsRef.set(settings);

      updateStatus("PUBLISHED");

      if ($("lastUpdatedInfo")) {
        $("lastUpdatedInfo").textContent =
          new Date().toLocaleTimeString();
      }

      showMessage(
        "Successfully published! Broadcast page will receive the screen update."
      );

    } catch (error) {
      console.error("Publish error:", error);

      showMessage(
        "Publish failed: " + error.message
      );

    } finally {
      isPublishing = false;

      setButtonLoading(
        button,
        false,
        "PUBLISH TO BROADCAST"
      );
    }
  }

  $("publishScreenBtn")?.addEventListener(
    "click",
    publishScreen
  );

  // =====================================
  // END STREAM BUTTON
  // =====================================

  const publishButton = $("publishScreenBtn");

  if (publishButton) {
    const endStreamButton = document.createElement("button");

    endStreamButton.id = "endStreamBtn";
    endStreamButton.type = "button";
    endStreamButton.textContent = "END STREAM";

    endStreamButton.className = publishButton.className;

    Object.assign(endStreamButton.style, {
      background: "#dc2626",
      color: "#ffffff",
      border: "1px solid #ef4444",
      marginTop: "12px",
      cursor: "pointer"
    });

    publishButton.insertAdjacentElement(
      "afterend",
      endStreamButton
    );

    endStreamButton.addEventListener("click", async () => {

      const confirmed = confirm(
        "Are you sure you want to END the live stream? This will stop the public broadcast."
      );

      if (!confirmed) return;

      endStreamButton.disabled = true;
      endStreamButton.textContent = "ENDING STREAM...";

      try {
        await settingsRef.set({
          screen: "ended",
          screenName: "GT ESPORTS INDIA - STREAM ENDED",
          ended: true,
          updatedAt: firebase.database.ServerValue.TIMESTAMP
        });

        updateStatus("STREAM ENDED");

        showMessage(
          "STREAM ENDED",
          "GT ESPORTS INDIA broadcast has been stopped."
        );

      } catch (error) {
        console.error("End stream error:", error);

        showMessage(
          "Unable to end stream: " + error.message
        );

      } finally {
        endStreamButton.disabled = false;
        endStreamButton.textContent = "END STREAM";
      }

    });
  }

  // =====================================
  // RESET SCREEN
  // =====================================

  $("resetScreenBtn")?.addEventListener("click", () => {
    if (!confirm("YouTube Live screen select karein?")) {
      return;
    }

    selectScreen("youtube");
  });

  // =====================================
  // LOAD CURRENT SETTINGS
  // =====================================

  async function loadCurrentSettings() {
    try {
      const snapshot = await settingsRef.once("value");

      const settings = snapshot.val();

      if (!settings) return;

      if (settings.youtubeUrl && $("youtubeLiveUrl")) {
        $("youtubeLiveUrl").value = settings.youtubeUrl;
      }

      if (settings.screen && views[settings.screen]) {
        selectScreen(settings.screen);
      }

      if ($("lastUpdatedInfo") && settings.updatedAt) {
        $("lastUpdatedInfo").textContent =
          new Date(settings.updatedAt).toLocaleString();
      }

    } catch (error) {
      console.error(
        "Settings load failed:",
        error
      );
    }
  }

  // =====================================
  // INITIALIZE
  // =====================================

  try {
    await loadMediaLibrary();
    await loadCurrentSettings();

    if ($("publicPageStatus")) {
      $("publicPageStatus").textContent =
        "FIREBASE CONNECTED";
    }

    console.log(
      "GT Broadcast Admin Firebase connected."
    );

  } catch (error) {
    console.error(error);

    showMessage(
      "Firebase connection error: " + error.message
    );
  }

});
