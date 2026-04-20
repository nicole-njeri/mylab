const audio = document.getElementById("audio");
const playPauseBtn = document.getElementById("playPause");
const volumeSlider = document.getElementById("volume");
const muteBtn = document.getElementById("muteBtn");
const timeDisplay = document.getElementById("time");
const forwardBtn = document.getElementById("forward");
const backwardBtn = document.getElementById("backward");
const fileInput = document.getElementById("fileInput");
const seek = document.getElementById("seek");
const statusEl = document.getElementById("status");
const loopBtn = document.getElementById("loopBtn");
const loadBtn = document.getElementById("loadBtn");
const speedButtons = document.querySelectorAll("[data-speed]");
const speedSelect = document.getElementById("speed");
const loopState = document.getElementById("loopState");
const speedState = document.getElementById("speedState");

let isSeeking = false;

function clamp(n, min, max) {
    return Math.min(max, Math.max(min, n));
}

function setStatus(text) {
    if (!statusEl) return;
    statusEl.textContent = text;
}

function setSpeed(rate) {
    const r = Number(rate);
    if (!Number.isFinite(r) || r <= 0) return;
    audio.playbackRate = r;
    if (speedState) speedState.textContent = `${audio.playbackRate}×`;
    setStatus(`Speed: ${audio.playbackRate}×`);

    if (speedSelect) {
        speedSelect.value = String(r);
    }

    if (speedButtons && speedButtons.length) {
        speedButtons.forEach((b) => {
            const isActive = Number(b.getAttribute("data-speed")) === r;
            b.classList.toggle("active", isActive);
            if (isActive) b.setAttribute("aria-pressed", "true");
            else b.setAttribute("aria-pressed", "false");
        });
    }
}

// Play and Pause
playPauseBtn.addEventListener("click", () => {
    if (audio.paused) {
        audio.play().then(() => {
            playPauseBtn.textContent = "Pause";
            setStatus("Playing");
        }).catch(() => {
            setStatus("Press play after selecting a file");
        });
    } else {
        audio.pause();
        playPauseBtn.textContent = "Play";
        setStatus("Paused");
    }
});

// Volume Control
volumeSlider.addEventListener("input", () => {
    audio.volume = Number(volumeSlider.value);
    if (audio.volume === 0) setStatus("Volume: 0%");
});

// Mute and Unmute
muteBtn.addEventListener("click", () => {
    audio.muted = !audio.muted;
    muteBtn.textContent = audio.muted ? "Unmute" : "Mute";
    setStatus(audio.muted ? "Muted" : "Unmuted");
});

// Skip Forward
forwardBtn.addEventListener("click", () => {
    audio.currentTime = clamp(audio.currentTime + 5, 0, Number.isFinite(audio.duration) ? audio.duration : audio.currentTime + 5);
});

// Skip Backward
backwardBtn.addEventListener("click", () => {
    audio.currentTime = clamp(audio.currentTime - 5, 0, Number.isFinite(audio.duration) ? audio.duration : audio.currentTime);
});

// Format Time
function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
}

// Update Time Display
audio.addEventListener("timeupdate", () => {
    if (seek && !isSeeking) {
        const d = Number.isFinite(audio.duration) ? audio.duration : 0;
        const value = d > 0 ? (audio.currentTime / d) * 1000 : 0;
        seek.value = String(Math.round(clamp(value, 0, 1000)));
    }

    timeDisplay.textContent = `${formatTime(audio.currentTime)} / ${formatTime(audio.duration)}`;
});

audio.addEventListener("loadedmetadata", () => {
    timeDisplay.textContent = `${formatTime(audio.currentTime)} / ${formatTime(audio.duration)}`;
    setStatus("Loaded");
});

audio.addEventListener("ended", () => {
    playPauseBtn.textContent = "Play";
    setStatus(audio.loop ? "Looping" : "Ended");
});

// Seek bar 
if (seek) {
    seek.addEventListener("input", () => {
        isSeeking = true;
        const d = Number.isFinite(audio.duration) ? audio.duration : 0;
        const pct = Number(seek.value) / 1000;
        const t = d > 0 ? pct * d : 0;
        timeDisplay.textContent = `${formatTime(t)} / ${formatTime(audio.duration)}`;
    });

    seek.addEventListener("change", () => {
        const d = Number.isFinite(audio.duration) ? audio.duration : 0;
        const pct = Number(seek.value) / 1000;
        if (d > 0) audio.currentTime = clamp(pct * d, 0, d);
        isSeeking = false;
    });
}

// Loop toggle
function syncLoopUI() {
    if (loopState) loopState.textContent = audio.loop ? "On" : "Off";
    loopBtn.classList.toggle("active", audio.loop);
}
loopBtn.addEventListener("click", () => {
    audio.loop = !audio.loop;
    syncLoopUI();
    setStatus(audio.loop ? "Loop enabled" : "Loop disabled");
});
syncLoopUI();

// Playback speed buttons
if (speedButtons && speedButtons.length) {
    speedButtons.forEach((btn) => {
        btn.setAttribute("aria-pressed", "false");
        btn.addEventListener("click", () => setSpeed(btn.getAttribute("data-speed")));
    });
}

if (speedSelect) {
    speedSelect.addEventListener("change", () => setSpeed(speedSelect.value));
}

setSpeed(speedSelect ? speedSelect.value : 1);

// Load a local file
fileInput.addEventListener("change", () => {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;

    const url = URL.createObjectURL(file);
    audio.src = url;
    audio.load();
    playPauseBtn.textContent = "Play";
    setStatus(`Loaded: ${file.name}`);
});

// Open file picker through custom button
if (loadBtn) {
    loadBtn.addEventListener("click", () => fileInput.click());
}

// Keyboard controls
document.addEventListener("keydown", (e) => {
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
    const typing = tag === "input" || tag === "select" || tag === "textarea";
    if (typing) return;

    if (e.code === "Space") {
        e.preventDefault();
        playPauseBtn.click();
        return;
    }

    if (e.key === "m" || e.key === "M") {
        muteBtn.click();
        return;
    }

    if (e.key === "l" || e.key === "L") {
        loopBtn.click();
        return;
    }

    if (e.key === "ArrowLeft") {
        e.preventDefault();
        backwardBtn.click();
        return;
    }

    if (e.key === "ArrowRight") {
        e.preventDefault();
        forwardBtn.click();
        return;
    }

    if (e.key === "ArrowUp") {
        e.preventDefault();
        const v = clamp(audio.volume + 0.05, 0, 1);
        audio.volume = v;
        volumeSlider.value = String(v);
        setStatus(`Volume: ${Math.round(v * 100)}%`);
        return;
    }

    if (e.key === "ArrowDown") {
        e.preventDefault();
        const v = clamp(audio.volume - 0.05, 0, 1);
        audio.volume = v;
        volumeSlider.value = String(v);
        setStatus(`Volume: ${Math.round(v * 100)}%`);
        return;
    }
});