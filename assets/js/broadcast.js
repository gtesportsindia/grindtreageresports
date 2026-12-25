/* =========================================
   GT ESPORTS INDIA
   PUBLIC BROADCAST - FIREBASE CONNECTED
   PERSISTENT YOUTUBE LIVE AUDIO + VIDEO
========================================= */

document.addEventListener("DOMContentLoaded", () => {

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
    console.error("Firebase SDK not loaded.");
    return;
  }

  if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
  }

  const db = firebase.database();
  const settingsRef = db.ref("broadcast/settings");

  // =====================================
  // MOBILE NAVIGATION
  // =====================================

  const mobileMenu = $("mobileMenu");
  const navLinks = document.querySelector(".nav-links");

  if (mobileMenu && navLinks) {
    mobileMenu.addEventListener("click", () => {
      navLinks.classList.toggle("open");
    });

    navLinks.querySelectorAll("a").forEach(link => {
      link.addEventListener("click", () => {
        navLinks.classList.remove("open");
      });
    });
  }

  // =====================================
  // EVENT COUNTDOWN
  // =====================================

  const EVENT_DATE = "2026-12-28T19:00:00+05:30";
  const eventTime = new Date(EVENT_DATE).getTime();

  function updateCountdown() {
    const difference = eventTime - Date.now();

    const days = $("days");
    const hours = $("hours");
    const minutes = $("minutes");
    const seconds = $("seconds");
    const message = $("countdown-message");

    if (!days || !hours || !minutes || !seconds) return;

    if (difference <= 0) {
      days.textContent = "00";
      hours.textContent = "00";
      minutes.textContent = "00";
      seconds.textContent = "00";

      if (message) {
        message.textContent = "The scheduled event time has arrived.";
      }
      return;
    }

    days.textContent = String(
      Math.floor(difference / 86400000)
    ).padStart(2, "0");

    hours.textContent = String(
      Math.floor(difference / 3600000) % 24
    ).padStart(2, "0");

    minutes.textContent = String(
      Math.floor(difference / 60000) % 60
    ).padStart(2, "0");

    seconds.textContent = String(
      Math.floor(difference / 1000) % 60
    ).padStart(2, "0");

    if (message) {
      message.textContent = "Get ready for the next GT showdown.";
    }
  }

  updateCountdown();
  setInterval(updateCountdown, 1000);

  // =====================================
  // MAIN BROADCAST DISPLAY
  // =====================================

  const videoContainer = document.querySelector(".video-container");
  const streamTitle = $("streamTitle");
  const liveStatus = $("liveStatus");

  if (!videoContainer) {
    console.error("Video container not found.");
    return;
  }

  // Keep the broadcast container as the positioning parent.
  if (getComputedStyle(videoContainer).position === "static") {
    videoContainer.style.position = "relative";
  }

  const display = document.createElement("div");
  display.id = "remoteBroadcastScreen";
  display.className = "remote-broadcast-screen";

  videoContainer.innerHTML = "";
  videoContainer.appendChild(display);

  // =====================================
  // SINGLE PERSISTENT YOUTUBE PLAYER
  // AUDIO + VIDEO SAME PLAYER
  // =====================================

  let persistentYoutubeFrame = null;
  let currentYoutubeUrl = "";
  let latestYoutubeUrl = "";

  function prepareYoutubeUrl(url) {
    if (!url) return "";

    try {
      const parsed = new URL(url);

      parsed.searchParams.set("autoplay", "1");
      parsed.searchParams.set("playsinline", "1");
      parsed.searchParams.set("enablejsapi", "1");
      parsed.searchParams.set("mute", "0");
      parsed.searchParams.set("controls", "0");
      parsed.searchParams.set("disablekb", "1");

      return parsed.toString();

    } catch (error) {
      console.error("Invalid YouTube URL:", error);
      return "";
    }
  }

  function ensureYoutubePlayer(url) {
    if (!url) return;

    const preparedUrl = prepareYoutubeUrl(url);

    if (!preparedUrl) return;

    if (!persistentYoutubeFrame) {
      persistentYoutubeFrame = document.createElement("iframe");

      persistentYoutubeFrame.id = "persistentYoutubePlayer";
      persistentYoutubeFrame.title = "GT ESPORTS INDIA Live Broadcast";

      persistentYoutubeFrame.allow =
        "autoplay; encrypted-media; picture-in-picture";

      persistentYoutubeFrame.setAttribute("allowfullscreen", "");

      // IMPORTANT:
      // YouTube iframe is a separate child of videoContainer.
      // clearDisplay() will never remove this iframe.

      Object.assign(persistentYoutubeFrame.style, {
        position: "absolute",
        inset: "0",
        width: "100%",
        height: "100%",
        border: "0",
        zIndex: "1",
        opacity: "0",
        pointerEvents: "none",
        background: "#05040a"
      });

      videoContainer.appendChild(persistentYoutubeFrame);
    }

    // Do not reload the player if the URL is unchanged.
    if (preparedUrl !== currentYoutubeUrl) {
      currentYoutubeUrl = preparedUrl;
      persistentYoutubeFrame.src = preparedUrl;
    }

    latestYoutubeUrl = url;
  }

  // Show YouTube video on the broadcast screen.
  function showYoutubePlayer() {
    if (!persistentYoutubeFrame) return;

    persistentYoutubeFrame.style.opacity = "1";
    persistentYoutubeFrame.style.zIndex = "3";
    persistentYoutubeFrame.style.pointerEvents = "auto";

    display.style.background = "transparent";
    display.style.pointerEvents = "none";
  }

  // Keep YouTube iframe attached and playing behind other screens.
  function parkYoutubePlayer() {
    if (!persistentYoutubeFrame) return;

    persistentYoutubeFrame.style.opacity = "0";
    persistentYoutubeFrame.style.zIndex = "1";
    persistentYoutubeFrame.style.pointerEvents = "none";

    display.style.background = "#05040a";
    display.style.pointerEvents = "auto";
  }

  // =====================================
  // BROADCAST SCREEN STYLES
  // =====================================

  const style = document.createElement("style");

  style.textContent = `
    .remote-broadcast-screen {
      width: 100%;
      aspect-ratio: 16 / 9;
      position: relative;
      overflow: hidden;
      background: #05040a;
      border-radius: inherit;
      z-index: 2;
    }

    .remote-broadcast-screen iframe,
    .remote-broadcast-screen video,
    .remote-broadcast-screen img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      border: 0;
      object-fit: contain;
      background: #05040a;
    }

    .remote-message {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      text-align: center;
      padding: 20px;
      color: white;
      background:
        radial-gradient(circle,rgba(147,51,234,.22),transparent 65%),
        #080610;
    }

    .remote-message h2 {
      font-family: Orbitron,sans-serif;
      font-size: clamp(18px,4vw,36px);
      margin-bottom: 10px;
    }

    .remote-message p {
      color: #c4b5d5;
      font-size: 12px;
    }

    .remote-point-table {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      overflow: auto;
      padding: 3%;
      background:
        radial-gradient(circle at top,rgba(147,51,234,.2),transparent 65%),
        #080610;
      color: white;
    }

    .remote-point-table h2 {
      text-align: center;
      font-family: Orbitron,sans-serif;
      font-size: clamp(16px,3vw,28px);
      margin-bottom: 15px;
    }

    .remote-point-table table {
      width: 100%;
      border-collapse: collapse;
      text-align: center;
      font-size: clamp(9px,1.3vw,14px);
    }

    .remote-point-table th {
      color: #d8b4fe;
      background: rgba(147,51,234,.2);
      padding: 10px 5px;
    }

    .remote-point-table td {
      padding: 9px 5px;
      border-bottom: 1px solid rgba(168,85,247,.2);
    }

    .remote-point-table tr:first-child td {
      background: rgba(147,51,234,.12);
    }
  `;

  document.head.appendChild(style);

  // =====================================
  // SCREEN HELPERS
  // =====================================

  let currentScreenKey = "";

  let currentBroadcastVideo = null;
  let broadcastSyncTimer = null;

  function clearDisplay() {
    // Only clear the visual screen.
    // Persistent YouTube iframe is outside this element.
    display.innerHTML = "";
  }

  function showMessage(title, subtitle) {
    clearDisplay();

    const box = document.createElement("div");
    box.className = "remote-message";

    const heading = document.createElement("h2");
    heading.textContent = title;

    const paragraph = document.createElement("p");
    paragraph.textContent = subtitle || "";

    box.appendChild(heading);
    box.appendChild(paragraph);

    display.appendChild(box);
  }

  function updateStatus(screen, settings) {
    if (liveStatus) {
      const statuses = {
        youtube: "LIVE",
        starting: "STARTING",
        ending: "ENDED",
        "point-table": "POINT TABLE",
        custom: "BROADCAST",
        highlights: "HIGHLIGHTS",
        "team-showcase": "TEAM SHOWCASE",
        "sponsor-showcase": "SPONSOR SHOWCASE"
      };

      liveStatus.textContent = statuses[screen] || "BROADCAST";
    }

    if (streamTitle) {
      streamTitle.textContent =
        settings.screenName ||
        "GT ESPORTS INDIA LIVE SHOWDOWN";
    }
  }

  // =====================================
  // YOUTUBE VISUAL SCREEN
  // =====================================

  function renderYoutube(settings) {
    if (!settings.youtubeEmbedUrl) {
      parkYoutubePlayer();

      showMessage(
        "YOUTUBE LIVE",
        "Waiting for YouTube stream."
      );

      return;
    }

    ensureYoutubePlayer(settings.youtubeEmbedUrl);
    showYoutubePlayer();
  }

  // =====================================
  // POINT TABLE SCREEN
  // =====================================

  function renderPointTable(settings) {
    clearDisplay();

    const panel = document.createElement("div");
    panel.className = "remote-point-table";

    const heading = document.createElement("h2");
    heading.textContent = "LIVE POINT TABLE";

    const info = document.createElement("p");
    info.style.textAlign = "center";
    info.style.color = "#c4b5d5";
    info.style.marginBottom = "12px";

    info.textContent = [
      settings.tournament,
      settings.round,
      settings.group
    ].filter(Boolean).join(" / ");

    const table = document.createElement("table");

    table.innerHTML = `
      <thead>
        <tr>
          <th>PL.</th>
          <th>NAME</th>
          <th>KILLS</th>
          <th>TOTAL</th>
        </tr>
      </thead>
      <tbody></tbody>
    `;

    const existingRows = $("pointTableBody");

    if (existingRows) {
      table.querySelector("tbody").innerHTML =
        existingRows.innerHTML;
    }

    panel.appendChild(heading);
    panel.appendChild(info);
    panel.appendChild(table);

    display.appendChild(panel);
  }

  // =====================================
  // STARTING / ENDING / CUSTOM MEDIA
  // =====================================

  function renderMedia(settings, screen) {
    const media = settings.media;

    currentBroadcastVideo = null;

    if (broadcastSyncTimer) {
      clearInterval(broadcastSyncTimer);
      broadcastSyncTimer = null;
    }

    if (!media || !media.url) {
      showMessage(
        screen === "starting"
          ? "STREAM STARTING"
          : screen === "ending"
            ? "STREAM ENDED"
            : "CUSTOM BROADCAST",
        "No media has been uploaded."
      );

      return;
    }

    if (media.type && media.type.startsWith("video/")) {
      const video = document.createElement("video");

      video.src = media.url;
      video.autoplay = true;
      video.muted = false;
      video.volume = 1;
      video.controls = false;
      video.loop = true;
      video.playsInline = true;
      video.preload = "auto";

      display.appendChild(video);

      currentBroadcastVideo = video;

      const startedAt = Number(settings.playbackStartedAt);

      function syncPlayback() {
        if (
          !video.duration ||
          !Number.isFinite(video.duration) ||
          !startedAt
        ) {
          return;
        }

        const elapsedSeconds = Math.max(
          0,
          (Date.now() - startedAt) / 1000
        );

        const targetTime = elapsedSeconds % video.duration;

        if (Math.abs(video.currentTime - targetTime) > 1.5) {
          video.currentTime = targetTime;
        }
      }

      video.addEventListener("loadedmetadata", () => {
        syncPlayback();

        video.play().catch(error => {
          console.log(
            "Video autoplay blocked. Viewer may need to enable playback:",
            error
          );
        });

        broadcastSyncTimer = setInterval(() => {
          if (currentBroadcastVideo === video) {
            syncPlayback();
          }
        }, 5000);

      }, { once: true });

    } else {
      const image = document.createElement("img");

      image.src = media.url;
      image.alt = media.name || "GT Broadcast Media";

      display.appendChild(image);
    }
  }

  // =====================================
  // APPLY ADMIN PUBLISHED SCREEN
  // =====================================

  function applyBroadcast(settings) {

    if (!settings || !settings.screen) {
      currentScreenKey = "";

      if (broadcastSyncTimer) {
        clearInterval(broadcastSyncTimer);
        broadcastSyncTimer = null;
      }

      currentBroadcastVideo = null;

      parkYoutubePlayer();

      showMessage(
        "GT ESPORTS INDIA",
        "Waiting for the broadcast to start."
      );

      return;
    }

    const allowedScreens = [
  "youtube",
  "point-table",
  "starting",
  "ending",
  "custom",
  "highlights",
  "team-showcase",
  "sponsor-showcase",
  "ended"
];

    if (!allowedScreens.includes(settings.screen)) {
      console.error("Unknown broadcast screen:", settings.screen);
      return;
    }

    // Always remember the latest YouTube URL.
    // Do not reload the player if the URL is unchanged.

    if (settings.youtubeEmbedUrl) {
      ensureYoutubePlayer(settings.youtubeEmbedUrl);
    }

    const screenKey = JSON.stringify({
      screen: settings.screen,
      youtubeEmbedUrl: settings.youtubeEmbedUrl || "",
      mediaUrl: settings.media?.url || "",
      mediaType: settings.media?.type || "",
      screenName: settings.screenName || "",
      playbackStartedAt: settings.playbackStartedAt || "",
      updatedAt: settings.updatedAt || ""
    });

    if (screenKey === currentScreenKey) return;

    // Stop previous preset-video synchronization only.
    // Do not stop or remove the YouTube player.

    if (broadcastSyncTimer) {
      clearInterval(broadcastSyncTimer);
      broadcastSyncTimer = null;
    }

    currentBroadcastVideo = null;

    currentScreenKey = screenKey;

    // Change YouTube visibility before rendering the new screen.
    if (settings.screen === "youtube") {
      showYoutubePlayer();
    } else {
      parkYoutubePlayer();
    }
    // Stop all media when stream is ended.
if (settings.screen === "ended") {
  if (persistentYoutubeFrame) {
    persistentYoutubeFrame.src = "about:blank";
  }

  currentYoutubeUrl = "";
  latestYoutubeUrl = "";

  if (currentBroadcastVideo) {
    currentBroadcastVideo.pause();
  }
}

    // Clear visual display only.
    clearDisplay();

    switch (settings.screen) {

      case "youtube":
        renderYoutube(settings);
        break;
case "ended":
  showMessage(
    "GT ESPORTS INDIA",
    "STREAM ENDED"
  );
  break;
      case "point-table":
        renderPointTable(settings);
        break;

      case "starting":
      case "ending":
      case "custom":
      case "highlights":
      case "team-showcase":
      case "sponsor-showcase":
        renderMedia(settings, settings.screen);
        break;
    }

    updateStatus(settings.screen, settings);

    console.log(
      "Broadcast screen updated:",
      settings.screen
    );
  }

  // =====================================
  // FIREBASE REALTIME CONNECTION
  // =====================================

  settingsRef.on(
    "value",
    snapshot => {
      const settings = snapshot.val();

      console.log("Firebase broadcast settings:", settings);

      applyBroadcast(settings);
    },
    error => {
      console.error("Broadcast Firebase error:", error);

      parkYoutubePlayer();

      showMessage(
        "BROADCAST CONNECTION ERROR",
        "Please check Firebase database rules and connection."
      );
    }
  );

  // =====================================
  // COMMENTS - EXISTING FRONTEND DEMO
  // =====================================

  const commentForm = $("comment-form");
  const commentInput = $("comment-input");
  const commentList = $("comment-list");
  const commentCount = $("comment-count");
  const emptyComments = $("empty-comments");

  let totalComments = 0;

  function updateCommentCount() {
    if (commentCount) {
      commentCount.textContent =
        `${totalComments} ${totalComments === 1 ? "COMMENT" : "COMMENTS"}`;
    }
  }

  if (commentForm && commentInput && commentList) {
    commentForm.addEventListener("submit", event => {
      event.preventDefault();

      const message = commentInput.value.trim();

      if (!message) return;

      if (message.length > 250) {
        alert("Comment must be 250 characters or less.");
        return;
      }

      if (emptyComments) {
        emptyComments.remove();
      }

      const comment = document.createElement("div");
      comment.className = "comment-item";

      const username = document.createElement("strong");
      username.textContent = "GT Viewer";

      const paragraph = document.createElement("p");
      paragraph.textContent = message;

      comment.appendChild(username);
      comment.appendChild(paragraph);

      commentList.appendChild(comment);

      totalComments++;
      updateCommentCount();

      commentInput.value = "";
      commentList.scrollTop = commentList.scrollHeight;
    });
  }

  updateCommentCount();

  // =====================================
  // CURRENT YEAR
  // =====================================

  const yearElement = $("current-year");

  if (yearElement) {
    yearElement.textContent = new Date().getFullYear();
  }

  // =====================================
  // ACTIVE NAVIGATION
  // =====================================

  const sections = document.querySelectorAll("main section[id]");
  const navigationItems = document.querySelectorAll(".nav-links a");

  if ("IntersectionObserver" in window) {
    const navObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;

        navigationItems.forEach(link => {
          link.classList.toggle(
            "active",
            link.getAttribute("href") === `#${entry.target.id}`
          );
        });
      });
    }, {
      rootMargin: "-30% 0px -60% 0px"
    });

    sections.forEach(section => navObserver.observe(section));
  }

  console.log("GT ESPORTS INDIA Public Broadcast connected.");

});