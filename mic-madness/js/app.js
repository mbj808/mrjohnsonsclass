import { EFFECTS } from "./effects.js";
import { MicEngine, peakFromAnalyser, rmsFromAnalyser } from "./audio.js";
import { SOUNDS, playSound } from "./sounds.js";
import { BEATS, BeatPlayer } from "./beats.js";
import { Visualizer } from "./visualizer.js";
import { downloadBlob, encodeWav } from "./wav.js";
import { createParrot } from "./parrot.js";

const HIGH_SCORE_KEY = "mic-madness-yell-highscore";
const MAX_CLIP_MS = 60000;
const MAX_STUDIO_MS = 90000;

const engine = new MicEngine();
const state = {
  effectId: "normal",
  monitorOn: false,
  clips: [],
  studioTakes: [],
  clipRecorder: null,
  studioRecorder: null,
  clipTimer: null,
  studioTimer: null,
  clipStartedAt: 0,
  studioStartedAt: 0,
  playbackReverse: false,
  playbackRate: 1,
  yellScore: 0,
  yellHigh: Number(localStorage.getItem(HIGH_SCORE_KEY) || 0),
  yelling: false,
  yellUntil: 0,
  displayLevel: 0,
  beatPlayer: null,
  studioMix: null,
  visualizer: null,
  parrot: null,
};

const els = {};

function $(id) {
  return document.getElementById(id);
}

function showBanner(message, kind = "info") {
  els.banner.hidden = false;
  els.banner.dataset.kind = kind;
  els.banner.textContent = message;
}

function hideBanner() {
  els.banner.hidden = true;
}

function setMicUi(ready) {
  els.micStart.hidden = ready;
  els.micStop.hidden = !ready;
  els.micStatus.textContent = ready ? "Mic is on!" : "Mic is off";
  els.micStatus.dataset.on = ready ? "yes" : "no";
  document.body.dataset.mic = ready ? "on" : "off";
}

function friendlyMicError(error) {
  const name = error?.name || "";
  const code = error?.code || "";
  if (code === "insecure") {
    return "The microphone only works on a safe https page, like the class website.";
  }
  if (code === "unsupported" || name === "NotSupportedError") {
    return "This browser cannot use a microphone. Try Chrome, Safari, or Edge.";
  }
  if (name === "NotAllowedError" || name === "PermissionDeniedError") {
    return "The microphone is blocked. Ask a grown-up to tap the lock or camera icon by the web address and allow the mic. On iPad, check Settings → Safari → Microphone.";
  }
  if (name === "NotFoundError" || name === "DevicesNotFoundError") {
    return "No microphone was found. Plug in the USB mic, then try again.";
  }
  if (name === "NotReadableError" || name === "TrackStartError") {
    return "The microphone is busy. Close other apps that might be using it, then try again.";
  }
  if (name === "OverconstrainedError") {
    return "That microphone could not start. Pick another mic from the list.";
  }
  return "The microphone could not start. Check the plug, then try again.";
}

async function refreshMicList() {
  const select = els.micSelect;
  const current = engine.deviceId;
  const devices = await engine.listMics();
  select.innerHTML = "";
  const fallback = document.createElement("option");
  fallback.value = "";
  fallback.textContent = "Default microphone";
  select.appendChild(fallback);
  devices.forEach((device, index) => {
    const option = document.createElement("option");
    option.value = device.deviceId;
    option.textContent = device.label || `Microphone ${index + 1}`;
    select.appendChild(option);
  });
  if ([...select.options].some((option) => option.value === current)) {
    select.value = current;
  }
}

async function startMic() {
  hideBanner();
  els.micStart.disabled = true;
  try {
    await engine.startMic(els.micSelect.value);
    engine.setEffect(state.effectId);
    engine.setMonitor(state.monitorOn);
    state.visualizer.setAnalyser(engine.analyser);
    state.visualizer.start();
    setMicUi(true);
    await refreshMicList();
    showBanner("Mic is ready! Wear headphones if you turn on Hear Myself.", "ok");
  } catch (error) {
    setMicUi(false);
    showBanner(friendlyMicError(error), "warn");
  } finally {
    els.micStart.disabled = false;
  }
}

function stopMic() {
  stopClipRecord(true);
  stopStudioRecord(true);
  if (state.beatPlayer) state.beatPlayer.stop();
  engine.stopMic(false);
  state.visualizer.setAnalyser(null);
  setMicUi(false);
  showBanner("Mic is off. Sound buttons still work!", "info");
}

function renderEffects(container, selected, onPick) {
  container.innerHTML = "";
  EFFECTS.forEach((effect) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "effect-btn";
    button.dataset.effect = effect.id;
    button.setAttribute("aria-pressed", effect.id === selected ? "true" : "false");
    button.innerHTML = `<span class="emoji">${effect.emoji}</span><span>${effect.label}</span>`;
    button.addEventListener("click", () => onPick(effect.id));
    container.appendChild(button);
  });
}

function setEffect(effectId) {
  state.effectId = effectId;
  engine.setEffect(effectId);
  if (state.studioMix && engine.effectChain) {
    try {
      engine.effectChain.output.connect(state.studioMix.voiceGain);
    } catch {
      // Mix node may already be connected.
    }
  }
  document.querySelectorAll(".effect-btn").forEach((button) => {
    button.setAttribute("aria-pressed", button.dataset.effect === effectId ? "true" : "false");
  });
}

function setMonitor(on) {
  state.monitorOn = on;
  engine.setMonitor(on);
  els.monitorToggle.setAttribute("aria-pressed", on ? "true" : "false");
  els.monitorToggle.textContent = on ? "Hear Myself: ON" : "Hear Myself: OFF";
  els.monitorToggle.classList.toggle("is-on", on);
}

function formatTime(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = String(total % 60).padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function renderClips() {
  els.clipList.innerHTML = "";
  if (!state.clips.length) {
    els.clipList.innerHTML = `<p class="empty">No clips yet. Hit Record and say something silly!</p>`;
    return;
  }
  state.clips.forEach((clip, index) => {
    const card = document.createElement("article");
    card.className = "clip-card";
    card.innerHTML = `
      <div class="clip-top">
        <strong>${clip.name}</strong>
        <span>${formatTime(clip.durationMs)}</span>
      </div>
      <div class="clip-actions">
        <button type="button" data-act="play">Play</button>
        <button type="button" data-act="download">Save</button>
        <button type="button" data-act="delete" class="ghost">Delete</button>
      </div>
    `;
    card.querySelector('[data-act="play"]').addEventListener("click", () => playClip(clip));
    card.querySelector('[data-act="download"]').addEventListener("click", () => downloadClip(clip));
    card.querySelector('[data-act="delete"]').addEventListener("click", () => {
      state.clips = state.clips.filter((item) => item.id !== clip.id);
      renderClips();
    });
    els.clipList.appendChild(card);
    clip.index = index;
  });
}

async function playClip(clip) {
  try {
    await engine.ensureContext();
    if (!clip.buffer) clip.buffer = await engine.blobToBuffer(clip.blob);
    engine.playBuffer(clip.buffer, {
      effectId: state.effectId,
      reverse: state.playbackReverse,
      rate: state.playbackRate,
    });
    showBanner(`Playing ${clip.name}${state.playbackReverse ? " backwards" : ""}!`, "ok");
  } catch (error) {
    showBanner("That clip could not play. Try recording it again.", "warn");
  }
}

async function downloadClip(clip) {
  try {
    await engine.ensureContext();
    if (!clip.buffer) clip.buffer = await engine.blobToBuffer(clip.blob);
    const wav = encodeWav(clip.buffer);
    downloadBlob(wav, `${clip.name.replace(/\s+/g, "-").toLowerCase()}.wav`);
  } catch {
    downloadBlob(clip.blob, `${clip.name.replace(/\s+/g, "-").toLowerCase()}.webm`);
  }
}

async function startClipRecord() {
  if (!engine.ready) {
    showBanner("Turn on the microphone first, then record.", "warn");
    return;
  }
  if (state.clipRecorder) return;
  try {
    await engine.ensureContext();
    const recorder = engine.startRecorder(engine.getDryStream(), async (blob) => {
      const durationMs = Date.now() - state.clipStartedAt;
      const clip = {
        id: `clip-${Date.now()}`,
        name: `Clip ${state.clips.length + 1}`,
        blob,
        durationMs,
        buffer: null,
      };
      try {
        clip.buffer = await engine.blobToBuffer(blob);
        clip.durationMs = Math.round(clip.buffer.duration * 1000);
      } catch {
        // Keep the blob even if decode fails.
      }
      state.clips.unshift(clip);
      renderClips();
      showBanner("Clip saved! Play it with any silly effect.", "ok");
    });
    state.clipRecorder = recorder;
    state.clipStartedAt = Date.now();
    els.recordClip.classList.add("is-hot");
    els.recordClip.textContent = "Stop";
    els.clipTimer.hidden = false;
    state.clipTimer = setInterval(() => {
      const elapsed = Date.now() - state.clipStartedAt;
      els.clipTimer.textContent = formatTime(elapsed);
      if (elapsed >= MAX_CLIP_MS) stopClipRecord();
    }, 200);
  } catch (error) {
    showBanner(error.message || "Recording could not start in this browser.", "warn");
  }
}

function stopClipRecord(silent = false) {
  if (!state.clipRecorder) return;
  if (state.clipRecorder.state !== "inactive") state.clipRecorder.stop();
  state.clipRecorder = null;
  clearInterval(state.clipTimer);
  els.recordClip.classList.remove("is-hot");
  els.recordClip.textContent = "Record";
  els.clipTimer.hidden = true;
  if (!silent) showBanner("Saving your clip...", "info");
}

function renderSounds() {
  els.soundGrid.innerHTML = "";
  SOUNDS.forEach((sound) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "sound-btn";
    button.style.setProperty("--sound", sound.color);
    button.innerHTML = `<span class="emoji">${sound.emoji}</span><span>${sound.label}</span>`;
    button.addEventListener("click", async () => {
      try {
        const context = await engine.ensureContext();
        playSound(context, sound.id);
        button.classList.add("pop");
        setTimeout(() => button.classList.remove("pop"), 180);
      } catch (error) {
        showBanner("Tap again so the sounds can start.", "warn");
      }
    });
    els.soundGrid.appendChild(button);
  });
}

function renderBeats() {
  els.beatGrid.innerHTML = "";
  BEATS.forEach((beat) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "beat-btn";
    button.dataset.beat = beat.id;
    button.setAttribute("aria-pressed", beat.id === "party" ? "true" : "false");
    button.innerHTML = `<span class="emoji">${beat.emoji}</span><span>${beat.label}</span>`;
    button.addEventListener("click", () => {
      document.querySelectorAll(".beat-btn").forEach((item) => {
        item.setAttribute("aria-pressed", item.dataset.beat === beat.id ? "true" : "false");
      });
      if (state.beatPlayer) state.beatPlayer.setBeat(beat.id);
    });
    els.beatGrid.appendChild(button);
  });
}

async function ensureBeatPlayer() {
  const context = await engine.ensureContext();
  if (!state.beatPlayer) {
    state.beatPlayer = new BeatPlayer(context, context.destination);
  }
  return state.beatPlayer;
}

async function toggleBeat() {
  const player = await ensureBeatPlayer();
  if (player.playing) {
    player.stop();
    els.beatToggle.textContent = "Play Beat";
    els.beatToggle.classList.remove("is-on");
  } else {
    player.start();
    els.beatToggle.textContent = "Stop Beat";
    els.beatToggle.classList.add("is-on");
  }
}

function renderStudioTakes() {
  els.studioList.innerHTML = "";
  if (!state.studioTakes.length) {
    els.studioList.innerHTML = `<p class="empty">No studio songs yet. Pick a beat and record!</p>`;
    return;
  }
  state.studioTakes.forEach((take) => {
    const card = document.createElement("article");
    card.className = "clip-card";
    card.innerHTML = `
      <div class="clip-top">
        <strong>${take.name}</strong>
        <span>${formatTime(take.durationMs)}</span>
      </div>
      <div class="clip-actions">
        <button type="button" data-act="play">Play</button>
        <button type="button" data-act="download">Save</button>
        <button type="button" data-act="delete" class="ghost">Delete</button>
      </div>
    `;
    card.querySelector('[data-act="play"]').addEventListener("click", () => playStudioTake(take));
    card.querySelector('[data-act="download"]').addEventListener("click", () => downloadClip(take));
    card.querySelector('[data-act="delete"]').addEventListener("click", () => {
      state.studioTakes = state.studioTakes.filter((item) => item.id !== take.id);
      renderStudioTakes();
    });
    els.studioList.appendChild(card);
  });
}

async function playStudioTake(take) {
  try {
    await engine.ensureContext();
    if (!take.buffer) take.buffer = await engine.blobToBuffer(take.blob);
    engine.playBuffer(take.buffer, { effectId: "normal", reverse: false, rate: 1 });
    showBanner(`Playing ${take.name}!`, "ok");
  } catch {
    showBanner("That studio song could not play.", "warn");
  }
}

async function startStudioRecord() {
  if (!engine.ready) {
    showBanner("Turn on the microphone first, then record your song.", "warn");
    return;
  }
  if (state.studioRecorder) return;
  try {
    const context = await engine.ensureContext();
    const player = await ensureBeatPlayer();
    const mix = context.createGain();
    const voiceGain = context.createGain();
    const beatGain = context.createGain();
    voiceGain.gain.value = 1;
    beatGain.gain.value = 0.7;
    const dest = context.createMediaStreamDestination();
    engine.effectChain.output.connect(voiceGain);
    voiceGain.connect(mix);
    player.output.connect(beatGain);
    beatGain.connect(mix);
    mix.connect(dest);
    state.studioMix = { mix, voiceGain, beatGain, dest, player };

    if (!player.playing) {
      player.start();
      els.beatToggle.textContent = "Stop Beat";
      els.beatToggle.classList.add("is-on");
    }

    const recorder = engine.startRecorder(dest.stream, async (blob) => {
      const take = {
        id: `song-${Date.now()}`,
        name: `Song ${state.studioTakes.length + 1}`,
        blob,
        durationMs: Date.now() - state.studioStartedAt,
        buffer: null,
      };
      try {
        take.buffer = await engine.blobToBuffer(blob);
        take.durationMs = Math.round(take.buffer.duration * 1000);
      } catch {
        // Keep the blob.
      }
      state.studioTakes.unshift(take);
      renderStudioTakes();
      showBanner("Studio song saved! Play it or download it.", "ok");
    });
    state.studioRecorder = recorder;
    state.studioStartedAt = Date.now();
    els.studioRecord.classList.add("is-hot");
    els.studioRecord.textContent = "Stop Song";
    els.studioTimer.hidden = false;
    state.studioTimer = setInterval(() => {
      const elapsed = Date.now() - state.studioStartedAt;
      els.studioTimer.textContent = formatTime(elapsed);
      if (elapsed >= MAX_STUDIO_MS) stopStudioRecord();
    }, 200);
  } catch (error) {
    showBanner(error.message || "Studio recording could not start.", "warn");
  }
}

function stopStudioRecord(silent = false) {
  if (!state.studioRecorder) return;
  if (state.studioRecorder.state !== "inactive") state.studioRecorder.stop();
  state.studioRecorder = null;
  clearInterval(state.studioTimer);
  els.studioRecord.classList.remove("is-hot");
  els.studioRecord.textContent = "Record Song";
  els.studioTimer.hidden = true;
  if (state.studioMix) {
    const { mix, voiceGain, beatGain, player } = state.studioMix;
    try {
      engine.effectChain?.output.disconnect(voiceGain);
    } catch {
      // Effect may have been rebuilt.
    }
    try {
      player.output.disconnect(beatGain);
    } catch {
      // Already disconnected.
    }
    try {
      voiceGain.disconnect();
      beatGain.disconnect();
      mix.disconnect();
    } catch {
      // Already disconnected.
    }
    state.studioMix = null;
  }
  if (!silent) showBanner("Saving your studio song...", "info");
}

function startYell() {
  if (!engine.ready) {
    showBanner("Turn on the microphone, then yell!", "warn");
    return;
  }
  state.yelling = true;
  state.yellScore = 0;
  state.yellUntil = Date.now() + 3000;
  els.yellButton.textContent = "YELL NOW!";
  els.yellButton.classList.add("is-hot");
}

function updateMeters() {
  if (engine.analyser) {
    const rms = rmsFromAnalyser(engine.analyser);
    const peak = peakFromAnalyser(engine.analyser);
    const instant = Math.min(100, Math.round(Math.max(rms * 220, peak * 120)));
    state.displayLevel = instant > state.displayLevel
      ? instant
      : Math.max(instant, state.displayLevel * 0.86);
    const level = Math.round(state.displayLevel);
    els.levelFill.style.width = `${level}%`;
    els.levelLabel.textContent = `${level}`;

    if (state.yelling) {
      state.yellScore = Math.max(state.yellScore, level);
      if (Date.now() >= state.yellUntil) {
        state.yelling = false;
        els.yellButton.textContent = "Start Yell Contest";
        els.yellButton.classList.remove("is-hot");
        if (state.yellScore > state.yellHigh) {
          state.yellHigh = state.yellScore;
          localStorage.setItem(HIGH_SCORE_KEY, String(state.yellHigh));
          showBanner(`New high score: ${state.yellHigh}! Amazing yell!`, "ok");
        } else {
          showBanner(`You yelled a ${state.yellScore}! High score is ${state.yellHigh}.`, "info");
        }
      }
    }

    const shown = state.yelling ? state.yellScore : Math.max(state.yellScore, 0);
    els.yellScore.textContent = String(state.yelling ? state.yellScore : shown);
    els.yellFill.style.width = `${state.yelling ? state.yellScore : level}%`;
  } else {
    state.displayLevel = 0;
    els.levelFill.style.width = "0%";
    els.levelLabel.textContent = "0";
  }
  els.yellHigh.textContent = String(state.yellHigh);
  requestAnimationFrame(updateMeters);
}

function switchTab(tabId) {
  document.querySelectorAll(".tab").forEach((tab) => {
    const on = tab.dataset.tab === tabId;
    tab.setAttribute("aria-selected", on ? "true" : "false");
    tab.classList.toggle("is-active", on);
  });
  document.querySelectorAll(".panel").forEach((panel) => {
    panel.hidden = panel.id !== `panel-${tabId}`;
  });
  if (tabId === "loud") state.visualizer.resize();
  if (tabId !== "parrot") state.parrot?.stop();
}

function bind() {
  els.banner = $("banner");
  els.micStart = $("mic-start");
  els.micStop = $("mic-stop");
  els.micSelect = $("mic-select");
  els.micStatus = $("mic-status");
  els.monitorToggle = $("monitor-toggle");
  els.recordClip = $("record-clip");
  els.clipTimer = $("clip-timer");
  els.clipList = $("clip-list");
  els.soundGrid = $("sound-grid");
  els.beatGrid = $("beat-grid");
  els.beatToggle = $("beat-toggle");
  els.studioRecord = $("studio-record");
  els.studioTimer = $("studio-timer");
  els.studioList = $("studio-list");
  els.levelFill = $("level-fill");
  els.levelLabel = $("level-label");
  els.yellButton = $("yell-button");
  els.yellScore = $("yell-score");
  els.yellHigh = $("yell-high");
  els.yellFill = $("yell-fill");
  els.reverseToggle = $("reverse-toggle");
  els.speedSelect = $("speed-select");

  state.visualizer = new Visualizer($("visualizer"));
  state.visualizer.resize();
  window.addEventListener("resize", () => state.visualizer.resize());
  if (window.ResizeObserver) {
    new ResizeObserver(() => state.visualizer.resize()).observe($("visualizer"));
  }

  renderEffects($("effect-row"), state.effectId, setEffect);
  renderEffects($("effect-row-play"), state.effectId, setEffect);
  renderSounds();
  renderBeats();
  renderClips();
  renderStudioTakes();
  setMonitor(false);
  setMicUi(false);
  els.yellHigh.textContent = String(state.yellHigh);

  state.parrot = createParrot({
    accentGrid: $("accent-grid"),
    pirateToggle: $("pirate-toggle"),
    talkButton: $("parrot-talk"),
    stopTalkButton: $("parrot-stop"),
    speakButton: $("parrot-speak"),
    replayButton: $("parrot-replay"),
    textBox: $("parrot-text"),
    pitchInput: $("parrot-pitch"),
    rateInput: $("parrot-rate"),
    pitchValue: $("parrot-pitch-value"),
    rateValue: $("parrot-rate-value"),
    statusEl: $("parrot-status"),
    supportEl: $("parrot-support"),
  });
  state.parrot.bind();

  els.micStart.addEventListener("click", startMic);
  els.micStop.addEventListener("click", stopMic);
  els.micSelect.addEventListener("change", async () => {
    if (engine.ready) await startMic();
  });
  els.monitorToggle.addEventListener("click", () => setMonitor(!state.monitorOn));
  els.recordClip.addEventListener("click", () => {
    if (state.clipRecorder) stopClipRecord();
    else startClipRecord();
  });
  $("stop-play").addEventListener("click", () => engine.stopPlayback());
  els.reverseToggle.addEventListener("click", () => {
    state.playbackReverse = !state.playbackReverse;
    els.reverseToggle.setAttribute("aria-pressed", state.playbackReverse ? "true" : "false");
    els.reverseToggle.classList.toggle("is-on", state.playbackReverse);
  });
  els.speedSelect.addEventListener("change", () => {
    state.playbackRate = Number(els.speedSelect.value) || 1;
  });
  els.yellButton.addEventListener("click", startYell);
  $("reset-high").addEventListener("click", () => {
    state.yellHigh = 0;
    localStorage.setItem(HIGH_SCORE_KEY, "0");
    els.yellHigh.textContent = "0";
  });
  els.beatToggle.addEventListener("click", toggleBeat);
  els.studioRecord.addEventListener("click", () => {
    if (state.studioRecorder) stopStudioRecord();
    else startStudioRecord();
  });

  document.querySelectorAll(".tab").forEach((tab) => {
    tab.addEventListener("click", () => switchTab(tab.dataset.tab));
  });

  if (navigator.mediaDevices?.addEventListener) {
    navigator.mediaDevices.addEventListener("devicechange", () => {
      refreshMicList().catch(() => {});
    });
  }

  updateMeters();
}

if (!location.pathname.endsWith("/") && !location.pathname.endsWith(".html")) {
  location.replace(`${location.pathname}/${location.search}${location.hash}`);
} else {
  bind();
}
