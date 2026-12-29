let apiReady = false;
let players = [];
let watchTimer = null;

const ytUrlInput = document.getElementById("ytUrl");
const loadBtn = document.getElementById("loadBtn");
const reloadBtn = document.getElementById("reloadBtn");
const boxCountRange = document.getElementById("boxCount");
const boxCountNum = document.getElementById("boxCountNum");
const boxCountVal = document.getElementById("boxCountVal");
const colCountRange = document.getElementById("colCount");
const colCountVal = document.getElementById("colCountVal");
const watchDurationSelect = document.getElementById("watchDuration");
const autoplayToggle = document.getElementById("autoplayToggle");
const soundToggle = document.getElementById("soundToggle");
const videoGrid = document.getElementById("videoGrid");
const emptyState = document.getElementById("emptyState");
const statusBadge = document.getElementById("statusBadge");

// Called automatically by the YouTube IFrame API script
function onYouTubeIframeAPIReady() {
  apiReady = true;
}

// Extract 11-character YouTube Video ID
function extractVideoId(url) {
  if (!url) return null;
  const trimmed = url.trim();
  const regex =
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
  const match = trimmed.match(regex);
  if (match) return match[1];
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  return null;
}

// Sync box count controls
function syncBoxCount(value) {
  const clamped = Math.min(100, Math.max(1, parseInt(value, 10) || 1));
  boxCountRange.value = clamped;
  boxCountNum.value = clamped;
  boxCountVal.textContent = clamped;
}

boxCountRange.addEventListener("input", (e) => syncBoxCount(e.target.value));
boxCountNum.addEventListener("change", (e) => syncBoxCount(e.target.value));

// Update CSS grid columns immediately
colCountRange.addEventListener("input", (e) => {
  const cols = e.target.value;
  colCountVal.textContent = cols;
  document.documentElement.style.setProperty("--cols", cols);
});

// Clear existing players and timers
function destroyGrid() {
  if (watchTimer) {
    clearInterval(watchTimer);
    watchTimer = null;
  }
  players.forEach((p) => {
    if (p && typeof p.destroy === "function") {
      try {
        p.destroy();
      } catch (_) {}
    }
  });
  players = [];
  videoGrid.innerHTML = "";
}

// Build and load the grid
function buildGrid() {
  const videoId = extractVideoId(ytUrlInput.value);
  if (!videoId) {
    alert("Please enter a valid YouTube video URL.");
    return;
  }

  if (!apiReady) {
    alert("YouTube Player API is still loading. Please try again in a second.");
    return;
  }

  const count = parseInt(boxCountNum.value, 10) || 4;
  const autoplay = autoplayToggle.checked ? 1 : 0;
  const mute = soundToggle.checked ? 0 : 1; // Muted by default so autoplay works
  const targetRatio = parseFloat(watchDurationSelect.value);

  destroyGrid();
  emptyState.style.display = "none";
  statusBadge.textContent = `Active: ${count} box${count > 1 ? "es" : ""}`;

  for (let i = 0; i < count; i++) {
    const box = document.createElement("div");
    box.className = "video-box";

    const label = document.createElement("span");
    label.className = "box-label";
    label.textContent = `#${i + 1}`;

    const placeholder = document.createElement("div");
    const playerId = `yt-player-${i}`;
    placeholder.id = playerId;

    box.appendChild(label);
    box.appendChild(placeholder);
    videoGrid.appendChild(box);

    const player = new YT.Player(playerId, {
      videoId,
      playerVars: {
        autoplay,
        mute,
        rel: 0,
        playsinline: 1,
        modestbranding: 1,
      },
      events: {
        onReady: (event) => {
          if (autoplay === 1) {
            event.target.playVideo();
          }
        },
      },
    });

    players.push(player);
  }

  // Monitor watch duration (50%, 80%, or 100%)
  if (targetRatio < 1) {
    watchTimer = setInterval(() => {
      players.forEach((player) => {
        if (!player || typeof player.getPlayerState !== "function") return;
        const state = player.getPlayerState();
        if (state === YT.PlayerState.PLAYING) {
          const duration = player.getDuration();
          const current = player.getCurrentTime();
          if (duration > 0 && current >= duration * targetRatio) {
            player.seekTo(0, true);
            player.playVideo();
          }
        }
      });
    }, 1000);
  }
}

loadBtn.addEventListener("click", buildGrid);

// Reload all boxes with one click
reloadBtn.addEventListener("click", () => {
  if (players.length === 0) {
    buildGrid();
    return;
  }
  const autoplay = autoplayToggle.checked;
  const unmute = soundToggle.checked;

  players.forEach((player) => {
    if (player && typeof player.seekTo === "function") {
      if (unmute) {
        player.unMute();
      } else {
        player.mute();
      }
      player.seekTo(0, true);
      if (autoplay) {
        player.playVideo();
      } else {
        player.pauseVideo();
      }
    }
  });
});

// Live toggle for sound without rebuilding the grid
soundToggle.addEventListener("change", () => {
  const unmute = soundToggle.checked;
  players.forEach((player) => {
    if (player && typeof player.mute === "function") {
      unmute ? player.unMute() : player.mute();
    }
  });
});

// Live toggle for autoplay/playback state
autoplayToggle.addEventListener("change", () => {
  const shouldPlay = autoplayToggle.checked;
  players.forEach((player) => {
    if (player && typeof player.playVideo === "function") {
      shouldPlay ? player.playVideo() : player.pauseVideo();
    }
  });
});