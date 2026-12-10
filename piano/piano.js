/* Piano Club
   A self-contained song-learning page: falling notes, sheet views,
   Web MIDI, a computer-keyboard fallback, and a small piano synth.
   Nothing here is loaded from the network at runtime.
*/
(function () {
  'use strict';

  var STORE = 'piano-club-v1';
  var START = 48; // C3
  var END = 84;   // C6
  var PX = 124;
  var CARD_W = 66;
  var CARD_H = 84;
  var EARLY = 0.62;
  var LATE = 0.55;
  var SVGNS = 'http://www.w3.org/2000/svg';
  var COLORS = { C: '#ff4f93', D: '#ff8a1e', E: '#f0b429', F: '#2fbe64', G: '#3c92ff', A: '#9b6bff', B: '#ff5d6c' };
  var NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  var CODE = {
    KeyA: 60, KeyW: 61, KeyS: 62, KeyE: 63, KeyD: 64, KeyF: 65, KeyT: 66, KeyG: 67,
    KeyY: 68, KeyH: 69, KeyU: 70, KeyJ: 71, KeyK: 72, KeyO: 73, KeyL: 74, KeyP: 75,
    Semicolon: 76, Quote: 77,
    KeyZ: 48, KeyX: 50, KeyC: 52, KeyV: 53, KeyB: 55, KeyN: 57, KeyM: 59
  };

  var SONGS = window.PIANO_SONGS || [];
  var settings = loadSettings();
  var current = null;
  var songDef = null;
  var GROUPS = [
    { id: 'first', title: 'First Songs' },
    { id: 'christmas', title: 'Christmas' },
    { id: 'hawaii', title: 'Hawaiʻi' },
    { id: 'classical', title: 'Classical' },
    { id: 'sing', title: 'Sing-Alongs' }
  ];
  var LEVEL_NAME = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
  var mode = 'lobby';
  var steps = [];
  var songBeat = -2.2;
  var endBeat = 0;
  var hits = 0;
  var mistakes = 0;
  var finishTimer = 0;
  var cardKey = '';
  var sheetKey = '';
  var staffSvg = null;
  var lastFocusT = null;
  var listenOriginBeat = 0;
  var listenOriginTime = 0;
  var toastTimer = 0;

  var ctx = null;
  var voiceBus = null;
  var noiseBuf = null;
  var userVoices = new Map();
  var demoVoices = new Map();
  var demoList = [];
  var demoTimers = [];
  var midiDown = new Set();
  var localCount = {};
  var pedal = false;
  var pedalHeld = new Set();
  var pointers = {};
  var midiAccess = null;
  var lastMidiOn = {};
  var keyEls = {};

  var $ = function (id) { return document.getElementById(id); };
  var titleEl = $('title');
  var lane = $('lane');
  var cards = $('cards');
  var callout = $('callout');
  var sheet = $('sheet');
  var lobby = $('lobby');
  var done = $('done');
  var keysEl = $('keys');
  var speedInput = $('speed');
  var speedVal = $('speed-val');
  var waitBtn = $('wait');
  var waitLabel = $('wait-label');
  var listenBtn = $('listen');
  var restartBtn = $('restart');
  var printBtn = $('print');
  var progressBar = $('progress-bar');
  var unlock = $('unlock');

  function el(tag, attrs) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'class') n.className = attrs[k];
      else if (k === 'text') n.textContent = attrs[k];
      else n.setAttribute(k, attrs[k]);
    });
    for (var i = 2; i < arguments.length; i++) {
      if (arguments[i] != null) n.append(arguments[i]);
    }
    return n;
  }
  function svgEl(tag, attrs) {
    var n = document.createElementNS(SVGNS, tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    return n;
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function isBlack(m) { var p = ((m % 12) + 12) % 12; return p === 1 || p === 3 || p === 6 || p === 8 || p === 10; }
  function pcOf(m) { return NAMES[((m % 12) + 12) % 12]; }
  function letterOf(m) { return pcOf(m).replace('#', '♯'); }
  function spell(note) {
    var name = note && note.name;
    if (name) {
      var m = /^([A-G])(#|b)?/.exec(name);
      if (m) return m[1] + (m[2] === '#' ? '♯' : m[2] === 'b' ? '♭' : '');
    }
    return letterOf(note.p);
  }
  function accidentalKind(note) {
    var name = (note && note.name) || '';
    if (name.indexOf('#') >= 0) return 'sharp';
    if (/[A-G]b/.test(name)) return 'flat';
    var pc = ((note.p % 12) + 12) % 12;
    if (!name && (pc === 1 || pc === 3 || pc === 6 || pc === 8 || pc === 10)) return 'sharp';
    return null;
  }
  function colorOf(m) { return COLORS[pcOf(m)[0]] || COLORS.C; }
  function darkInk(m) { return pcOf(m)[0] === 'E'; }
  function noteLabel(m) { return letterOf(m).replace('♯', '#') + (Math.floor(m / 12) - 1); }
  function dia(m) {
    var pc = ((m % 12) + 12) % 12;
    var map = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6];
    return Math.floor(m / 12) * 7 + map[pc];
  }
  function songEnd(song) {
    var end = 0;
    song.notes.forEach(function (n) { end = Math.max(end, n.t + n.d); });
    return end;
  }
  function barCount(song) { return Math.max(1, Math.round(songEnd(song) / (song.meter || 4))); }
  function hasLeft() {
    return !!(current && current.notes.some(function (n) { return n.h === 'L'; }));
  }
  function effectiveHand() {
    if (current && !hasLeft()) return 'R';
    return settings.hand;
  }
  function handOk(n) {
    var hand = effectiveHand();
    if (hand === 'both') return true;
    return n.h === hand;
  }
  function arrangement(song) {
    var level = settings.level || 'medium';
    var src = song.levels && (song.levels[level] || song.levels.medium);
    return {
      id: song.id,
      title: song.title,
      bpm: song.bpm,
      meter: song.meter || 4,
      blurb: song.blurb,
      category: song.category,
      level: level,
      levelName: LEVEL_NAME[level] || 'Medium',
      notes: src ? src.notes : song.notes
    };
  }
  function starsFor(id, level) {
    var bag = settings.stars[id];
    if (bag == null) return 0;
    if (typeof bag === 'number') return level === 'medium' ? bag : 0;
    return bag[level] || 0;
  }
  function saveStars(id, level, n) {
    var bag = settings.stars[id];
    if (typeof bag === 'number') bag = { medium: bag };
    if (!bag || typeof bag !== 'object') bag = {};
    if (n > (bag[level] || 0)) bag[level] = n;
    settings.stars[id] = bag;
  }
  function filteredNotes() {
    if (!current) return [];
    return current.notes.filter(handOk);
  }
  function beatsPerSec() {
    var bpm = current ? current.bpm : 96;
    return (bpm / 60) * (settings.speed / 100);
  }

  function loadSettings() {
    var base = { speed: 75, wait: true, hand: 'both', view: 'bubbles', level: 'medium', stars: {} };
    try {
      var raw = localStorage.getItem(STORE);
      if (!raw) return base;
      var data = JSON.parse(raw);
      if (typeof data.speed === 'number') base.speed = clamp(Math.round(data.speed / 5) * 5, 50, 125);
      if (typeof data.wait === 'boolean') base.wait = data.wait;
      if (data.hand === 'L' || data.hand === 'R' || data.hand === 'both') base.hand = data.hand;
      if (data.view === 'bubbles' || data.view === 'letters' || data.view === 'fingers' || data.view === 'staff') base.view = data.view;
      if (data.level === 'easy' || data.level === 'medium' || data.level === 'hard') base.level = data.level;
      if (data.stars && typeof data.stars === 'object') base.stars = data.stars;
    } catch (err) { /* private mode or bad json */ }
    return base;
  }
  function saveSettings() {
    try { localStorage.setItem(STORE, JSON.stringify(settings)); } catch (err) { /* ignore */ }
  }

  /* ---------- piano sound ---------- */
  function ensureAudio() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    if (!ctx) buildAudio();
    if (ctx && ctx.state !== 'running') {
      var pending = ctx.resume();
      if (pending && pending.then) pending.then(markAudio);
    } else markAudio();
    return !!ctx;
  }
  function markAudio() {
    if (ctx && ctx.state === 'running') unlock.hidden = true;
  }
  function buildAudio() {
    var AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC({ latencyHint: 'interactive' });
    voiceBus = ctx.createGain();
    voiceBus.gain.value = 0.9;
    var dry = ctx.createGain();
    dry.gain.value = 0.92;
    var send = ctx.createGain();
    send.gain.value = 0.2;
    var reverb = ctx.createConvolver();
    reverb.buffer = makeImpulse();
    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 18;
    comp.ratio.value = 2.6;
    comp.attack.value = 0.004;
    comp.release.value = 0.22;
    var master = ctx.createGain();
    master.gain.value = 0.86;
    voiceBus.connect(dry);
    voiceBus.connect(send);
    dry.connect(comp);
    send.connect(reverb);
    reverb.connect(comp);
    comp.connect(master);
    master.connect(ctx.destination);
    var len = Math.floor(ctx.sampleRate * 0.08);
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = noiseBuf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  }
  function makeImpulse() {
    var rate = ctx.sampleRate;
    var len = Math.floor(rate * 1.45);
    var buf = ctx.createBuffer(2, len, rate);
    for (var c = 0; c < 2; c++) {
      var data = buf.getChannelData(c);
      for (var i = 0; i < len; i++) {
        var t = i / len;
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 2.9) * (c ? 0.86 : 1);
      }
    }
    return buf;
  }
  function startVoice(midi, vel, when, releaseAt) {
    var t = Math.max(ctx.currentTime, when || ctx.currentTime);
    var freq = 440 * Math.pow(2, (midi - 69) / 12);
    var v = clamp((vel || 100) / 127, 0.2, 1);
    var bus = ctx.createGain();
    bus.gain.setValueAtTime(1, t);
    var filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(0.7, t);
    filter.frequency.setValueAtTime(Math.min(6800, freq * (3.2 + v * 3.4) + 500), t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(240, freq * 1.7), t + 0.24);
    var partials = [1, 2, 3, 4, 5, 6];
    var amps = [1, 0.48, 0.24, 0.13, 0.07, 0.035];
    var oscs = [];
    partials.forEach(function (n, i) {
      var o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(freq * n * (1 + 0.00018 * n * n), t);
      var g = ctx.createGain();
      var peak = 0.15 * v * amps[i];
      var dec = clamp((1.25 + (70 - midi) * 0.018) / Math.sqrt(n), 0.28, 2.5);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + 0.008);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak * 0.4), t + 0.09);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dec);
      if (releaseAt && releaseAt > t + 0.04 && releaseAt < t + dec) {
        g.gain.cancelScheduledValues(releaseAt);
        g.gain.setValueAtTime(Math.max(0.0002, peak * 0.35), releaseAt);
        g.gain.exponentialRampToValueAtTime(0.0001, releaseAt + 0.12);
      }
      o.connect(g);
      g.connect(filter);
      o.start(t);
      var stopAt = (releaseAt && releaseAt > t) ? releaseAt + 0.16 : t + dec + 0.06;
      try { o.stop(stopAt); } catch (err) { /* already stopped */ }
      oscs.push({ o: o, g: g });
    });
    var src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    var hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(Math.min(4200, freq * 4.2), t);
    hp.Q.setValueAtTime(0.65, t);
    var ng = ctx.createGain();
    ng.gain.setValueAtTime(Math.max(0.0001, 0.09 * v), t);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
    src.connect(hp);
    hp.connect(ng);
    ng.connect(bus);
    src.start(t);
    try { src.stop(t + 0.06); } catch (err) { /* ignore */ }
    filter.connect(bus);
    bus.connect(voiceBus);
    return { midi: midi, bus: bus, oscs: oscs, src: src, hp: hp, ng: ng, filter: filter, stopped: false, t0: t };
  }
  function hushOsc(p, t, rel, t0) {
    var start = t0 || t;
    if (start > t + 0.001) {
      try { p.o.stop(start); } catch (err) { /* not started */ }
      return;
    }
    var cur = 0.0001;
    try { cur = Math.max(0.0001, p.g.gain.value || 0.0001); } catch (err) { cur = 0.0001; }
    try {
      p.g.gain.cancelScheduledValues(t);
      p.g.gain.setValueAtTime(cur, t);
      p.g.gain.exponentialRampToValueAtTime(0.0001, t + rel);
      p.o.stop(t + rel + 0.03);
    } catch (err) { /* gone */ }
  }
  function releaseVoice(voice) {
    if (!voice || voice.stopped || !ctx) return;
    voice.stopped = true;
    var t = ctx.currentTime;
    var rel = 0.16 + Math.max(0, 62 - voice.midi) * 0.0035;
    voice.oscs.forEach(function (p) { hushOsc(p, t, rel, voice.t0); });
    var wait = Math.max(0, (voice.t0 || t) - t) + rel + 0.08;
    window.setTimeout(function () { disconnectVoice(voice); }, wait * 1000);
  }
  function killVoice(voice) {
    if (!voice || voice.stopped || !ctx) return;
    voice.stopped = true;
    var t = ctx.currentTime;
    voice.oscs.forEach(function (p) { hushOsc(p, t, 0.03, voice.t0); });
    var wait = Math.max(0.08, (voice.t0 || t) - t + 0.06);
    window.setTimeout(function () { disconnectVoice(voice); }, wait * 1000);
  }
  function disconnectVoice(voice) {
    [voice.bus, voice.filter, voice.src, voice.hp, voice.ng].forEach(function (n) {
      try { if (n) n.disconnect(); } catch (err) { /* gone */ }
    });
    voice.oscs.forEach(function (p) {
      try { p.o.disconnect(); p.g.disconnect(); } catch (err) { /* gone */ }
    });
  }
  function voiceOn(midi, vel, who, when, releaseAt) {
    if (!ensureAudio()) return;
    if (who === 'demo') {
      demoList.push(startVoice(midi, vel, when, releaseAt));
      return;
    }
    var prev = userVoices.get(midi);
    if (prev) killVoice(prev);
    userVoices.set(midi, startVoice(midi, vel, when, releaseAt));
  }
  function voiceOff(midi, who) {
    var map = who === 'demo' ? demoVoices : userVoices;
    var v = map.get(midi);
    if (!v) return;
    map.delete(midi);
    releaseVoice(v);
  }
  function locallyHeld(midi) { return midiDown.has(midi) || localCount[midi] > 0; }

  /* ---------- input ---------- */
  function userOn(midi, vel, source) {
    if (midi < 0 || midi > 127) return;
    ensureAudio();
    if (source === 'midi') {
      midiDown.add(midi);
    } else {
      localCount[midi] = (localCount[midi] || 0) + 1;
      if (localCount[midi] > 1) return;
    }
    pedalHeld.delete(midi);
    voiceOn(midi, vel, 'user');
    paintKey(midi);
    judge(midi);
  }
  function userOff(midi, source) {
    if (source === 'midi') {
      if (!midiDown.has(midi)) return;
      midiDown.delete(midi);
    } else {
      if (!localCount[midi]) return;
      localCount[midi] -= 1;
      if (localCount[midi] > 0) return;
      delete localCount[midi];
    }
    paintKey(midi);
    if (locallyHeld(midi)) return;
    if (pedal) { pedalHeld.add(midi); return; }
    voiceOff(midi, 'user');
  }
  function setPedal(on) {
    pedal = on;
    if (on) return;
    Array.from(pedalHeld).forEach(function (midi) {
      pedalHeld.delete(midi);
      if (!locallyHeld(midi)) voiceOff(midi, 'user');
    });
  }
  function panicMidi() {
    Array.from(midiDown).forEach(function (midi) { userOff(midi, 'midi'); });
    setPedal(false);
  }

  function onMidi(event) {
    var d = event.data;
    if (!d || d.length < 2) return;
    var cmd = d[0] & 0xf0;
    var ch = d[0] & 0x0f;
    if (ch === 9) return; // pads and drums, not the piano keys
    var note = d[1];
    var vel = d.length > 2 ? d[2] : 0;
    if (cmd === 0x90 && vel > 0) {
      var now = performance.now();
      if (lastMidiOn[note] && now - lastMidiOn[note] < 8) return;
      lastMidiOn[note] = now;
      userOn(note, vel, 'midi');
      return;
    }
    if (cmd === 0x80 || (cmd === 0x90 && vel === 0)) { userOff(note, 'midi'); return; }
    if (cmd === 0xb0 && note === 64) { setPedal(vel >= 64); return; }
    if (cmd === 0xb0 && (note === 123 || note === 120)) panicMidi();
  }
  function bindInputs() {
    if (!midiAccess) return;
    var inputs = Array.from(midiAccess.inputs.values());
    inputs.forEach(function (input) { input.onmidimessage = onMidi; });
    var btn = $('midi');
    btn.classList.remove('on', 'bad');
    if (!inputs.length) {
      btn.textContent = 'Plug in a keyboard';
      return;
    }
    btn.classList.add('on');
    if (inputs.length === 1) {
      var name = String(inputs[0].name || 'Keyboard').replace(/\s+/g, ' ').trim();
      if (name.length > 28) name = name.slice(0, 26) + '…';
      btn.textContent = 'MIDI: ' + name;
    } else {
      btn.textContent = 'MIDI: ' + inputs.length + ' keyboards';
    }
  }
  function connectMidi(fromUser) {
    var btn = $('midi');
    if (!navigator.requestMIDIAccess) {
      btn.textContent = 'No MIDI in this browser';
      btn.classList.add('bad');
      if (fromUser) toast('This browser has no MIDI. The on-screen keys still play.');
      return;
    }
    navigator.requestMIDIAccess({ sysex: false }).then(function (access) {
      midiAccess = access;
      access.onstatechange = function () { bindInputs(); };
      bindInputs();
    }).catch(function () {
      if (fromUser) {
        btn.textContent = 'Allow MIDI to connect';
        toast('Click Allow if Chrome asks to see MIDI devices.');
      }
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.repeat) return;
    if (e.code === 'Escape') {
      var help = $('help');
      if (help.open) help.close();
      return;
    }
    var midi = CODE[e.code];
    if (!midi) return;
    e.preventDefault();
    userOn(midi, 102, 'local');
  });
  document.addEventListener('keyup', function (e) {
    var midi = CODE[e.code];
    if (!midi) return;
    userOff(midi, 'local');
  });
  window.addEventListener('blur', function () {
    Object.keys(localCount).forEach(function (m) {
      localCount[m] = 1;
      userOff(Number(m), 'local');
    });
  });
  document.addEventListener('pointerdown', function () { ensureAudio(); });

  /* ---------- song engine ---------- */
  function makeSteps() {
    var map = new Map();
    filteredNotes().forEach(function (n) {
      var key = n.t.toFixed(3);
      if (!map.has(key)) map.set(key, { t: n.t, notes: [], status: 'pending', got: {} });
      map.get(key).notes.push(n);
    });
    return Array.from(map.values()).sort(function (a, b) { return a.t - b.t; });
  }
  function focusStep() {
    for (var i = 0; i < steps.length; i++) {
      if (steps[i].status === 'pending') return steps[i];
    }
    return null;
  }
  function stepFor(note) {
    for (var i = 0; i < steps.length; i++) {
      if (Math.abs(steps[i].t - note.t) < 0.001) return steps[i];
    }
    return null;
  }
  function judge(midi) {
    if (mode !== 'wait' && mode !== 'play') return;
    var step = focusStep();
    if (!step) return;
    var open = songBeat >= step.t - EARLY && (mode === 'wait' || songBeat <= step.t + LATE);
    if (!open) return;
    var needed = step.notes.map(function (n) { return n.p; });
    if (needed.indexOf(midi) === -1) {
      mistakes += 1;
      wrongFlash();
      return;
    }
    step.got[midi] = true;
    var ready = needed.every(function (p) { return step.got[p]; });
    if (!ready) return;
    step.status = 'hit';
    hits += 1;
    if (mode === 'wait' && songBeat < step.t) {
      songBeat = step.t;
      anchorAt(songBeat);
    }
    maybeFinish();
  }
  function wrongFlash() {
    callout.classList.remove('shake');
    void callout.offsetWidth;
    callout.classList.add('shake');
  }
  function maybeFinish() {
    if (mode !== 'wait' && mode !== 'play') return;
    if (steps.some(function (s) { return s.status === 'pending'; })) return;
    if (mode === 'play' && songBeat < endBeat - 0.05) return;
    if (finishTimer) return;
    finishTimer = window.setTimeout(showDone, 420);
  }
  function starCount() {
    var n = Math.max(1, steps.length);
    if (mistakes <= Math.max(1, Math.round(n * 0.08))) return 3;
    if (mistakes <= Math.max(3, Math.round(n * 0.28))) return 2;
    return 1;
  }
  function clearDemo() {
    demoTimers.forEach(function (id) { clearTimeout(id); });
    demoTimers = [];
    demoList.forEach(function (v) { killVoice(v); });
    demoList = [];
    demoVoices.clear();
    if (current) current.notes.forEach(function (n) { n._demo = false; });
  }
  function demoHold(n) {
    var beats = Math.max(0.35, n.d * 0.9);
    var bps = demoBps || beatsPerSec();
    return Math.min(beats, Math.max(0.35, bps * 2.1));
  }
  function buildRun() {
    clearTimeout(finishTimer);
    finishTimer = 0;
    clearDemo();
    hits = 0;
    mistakes = 0;
    steps = makeSteps();
    endBeat = 0;
    filteredNotes().forEach(function (n) { endBeat = Math.max(endBeat, n.t + n.d); });
    songBeat = -2.2;
    anchorAt(songBeat);
    cardKey = '';
    sheetKey = '';
    lastFocusT = null;
    done.hidden = true;
    buildCards();
    applyView();
  }
  function restart() {
    if (!current) return;
    mode = settings.wait ? 'wait' : 'play';
    buildRun();
    paintListen();
  }
  var clockBeat = -2.2;
  var clockTime = 0;
  var demoBps = 1;
  var demoAudio = false;
  function nowClock() {
    return performance.now() / 1000;
  }
  function anchorAt(beat) {
    clockBeat = beat;
    clockTime = nowClock();
  }
  function beatNow() {
    return clockBeat + (nowClock() - clockTime) * beatsPerSec();
  }
  function demoNow() {
    if (demoAudio && ctx) return ctx.currentTime;
    return performance.now() / 1000;
  }
  function armDemoClock() {
    demoBps = beatsPerSec();
    listenOriginBeat = songBeat;
    demoAudio = !!(ctx && ctx.state === 'running');
    listenOriginTime = demoNow();
  }
  function demoBeatNow() {
    return listenOriginBeat + (demoNow() - listenOriginTime) * (demoBps || beatsPerSec());
  }
  function demoTimeFor(beat) {
    return listenOriginTime + (beat - listenOriginBeat) / (demoBps || beatsPerSec());
  }
  function startListen() {
    if (!current) return;
    ensureAudio();
    var go = function () {
      clearTimeout(finishTimer);
      finishTimer = 0;
      done.hidden = true;
      clearDemo();
      hits = 0;
      mistakes = 0;
      steps = makeSteps();
      endBeat = 0;
      filteredNotes().forEach(function (n) { endBeat = Math.max(endBeat, n.t + n.d); });
      songBeat = -2.2;
      mode = 'listen';
      cardKey = '';
      sheetKey = '';
      armDemoClock();
      buildCards();
      paintListen();
      applyView();
    };
    if (ctx && ctx.state !== 'running' && ctx.resume) ctx.resume().then(go);
    else go();
  }
  function parkReady() {
    buildRun();
    mode = 'ready';
    songBeat = -0.4;
    anchorAt(songBeat);
    paintListen();
  }
  function stopListen(announce) {
    clearDemo();
    if (!current) { mode = 'lobby'; paintListen(); return; }
    parkReady();
    if (announce) toast('Press Play when you want to try it.');
  }
  function serviceDemo() {
    if (mode !== 'listen' || !ctx || ctx.state !== 'running' || !current) return;
    var now = ctx.currentTime;
    var beat = demoBeatNow();
    var horizon = beat + demoBps * 0.22;
    filteredNotes().forEach(function (n) {
      if (n._demo) return;
      if (n.t > horizon) return;
      if (n.t < beat - 0.08) { n._demo = true; return; }
      var when = demoTimeFor(n.t);
      if (when < now) when = now;
      var releaseAt = demoTimeFor(n.t + demoHold(n));
      n._demo = true;
      voiceOn(n.p, 92, 'demo', when, releaseAt);
    });
  }

  function tick(dt) {
    if (mode === 'ready' || mode === 'lobby' || mode === 'done') return;
    if (mode === 'listen') {
      songBeat = demoBeatNow();
      serviceDemo();
      if (songBeat > endBeat + 0.35) stopListen(true);
      return;
    }
    var beat = beatNow();
    if (mode === 'wait') {
      var step = focusStep();
      if (!step) { maybeFinish(); return; }
      songBeat = beat >= step.t ? step.t : beat;
      return;
    }
    if (mode === 'play') {
      songBeat = beat;
      steps.forEach(function (s) {
        if (s.status === 'pending' && songBeat > s.t + LATE) {
          s.status = 'miss';
          mistakes += 1;
        }
      });
      maybeFinish();
    }
  }

  /* ---------- keyboard ---------- */
  function buildKeyboard() {
    keysEl.innerHTML = '';
    var whites = [];
    for (var m = START; m <= END; m++) if (!isBlack(m)) whites.push(m);
    var w = 100 / whites.length;
    whites.forEach(function (midi, i) {
      var btn = el('button', { type: 'button', class: 'key white', 'data-midi': String(midi), 'aria-label': noteLabel(midi) });
      btn.style.left = (i * w) + '%';
      btn.style.width = w + '%';
      btn.append(el('span', { class: 'kname', text: noteLabel(midi) }));
      bindKey(btn, midi);
      keysEl.append(btn);
      keyEls[midi] = btn;
    });
    for (var n = START; n <= END; n++) {
      if (!isBlack(n)) continue;
      var prev = n - 1;
      while (isBlack(prev)) prev -= 1;
      var idx = whites.indexOf(prev);
      var bw = w * 0.58;
      var left = (idx + 1) * w - bw / 2;
      var btnB = el('button', { type: 'button', class: 'key black', 'data-midi': String(n), 'aria-label': noteLabel(n) });
      btnB.style.left = left + '%';
      btnB.style.width = bw + '%';
      bindKey(btnB, n);
      keysEl.append(btnB);
      keyEls[n] = btnB;
    }
    requestAnimationFrame(measureKeys);
  }
  function bindKey(btn, midi) {
    btn.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      try { btn.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      pointers[e.pointerId] = midi;
      userOn(midi, 94, 'local');
    });
    function up(e) {
      if (pointers[e.pointerId] == null) return;
      delete pointers[e.pointerId];
      userOff(midi, 'local');
    }
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }
  function paintKey(midi) {
    var btn = keyEls[midi];
    if (!btn) return;
    btn.classList.toggle('down', locallyHeld(midi) || demoLit(midi));
  }
  function demoLit(midi) {
    if (mode !== 'listen' || !current) return false;
    return filteredNotes().some(function (n) {
      return n.p === midi && songBeat >= n.t - 0.02 && songBeat < n.t + demoHold(n);
    });
  }
  function targetNotes() {
    if (!current) return [];
    if (mode === 'listen') {
      return filteredNotes().filter(function (n) {
        return songBeat >= n.t - 0.02 && songBeat < n.t + demoHold(n);
      });
    }
    if (mode === 'wait' || mode === 'play') {
      var step = focusStep();
      return step ? step.notes.slice() : [];
    }
    return [];
  }
  function paintTargets() {
    var targets = {};
    targetNotes().forEach(function (n) { targets[n.p] = n; });
    Object.keys(keyEls).forEach(function (m) {
      var btn = keyEls[m];
      var n = targets[m];
      var on = !!n;
      btn.classList.toggle('target', on);
      btn.classList.toggle('down', locallyHeld(Number(m)) || demoLit(Number(m)));
      if (on) btn.style.setProperty('--c', colorOf(n.p));
      else btn.style.removeProperty('--c');
    });
    Object.keys(keyEls).forEach(function (m) {
      var btn = keyEls[m];
      var chip = btn.querySelector('.finger-chip');
      var n = targets[m];
      if (!n) {
        if (chip) chip.remove();
        return;
      }
      if (!chip) {
        chip = el('span', { class: 'finger-chip' });
        btn.append(chip);
      }
      chip.textContent = String(n.f);
      chip.style.background = colorOf(n.p);
      chip.classList.toggle('ink-dark', darkInk(n.p));
    });
  }

  /* ---------- falling notes ---------- */
  function buildCards() {
    var key = (current ? current.id : '') + '|' + settings.level + '|' + effectiveHand();
    if (key === cardKey && cards.childElementCount) return;
    cardKey = key;
    cards.innerHTML = '';
    filteredNotes().forEach(function (n) {
      var card = el('div', { class: 'note-card' + (darkInk(n.p) ? ' ink-dark' : '') });
      card.style.setProperty('--c', colorOf(n.p));
      var face = el('div', { class: 'face' });
      face.append(el('span', { class: 'letter', text: spell(n) }));
      face.append(el('span', { class: 'finger', text: String(n.f) }));
      card.append(el('span', { class: 'mini-note', 'aria-hidden': 'true' }, noteIcon()));
      card.append(face);
      var stem = el('span', { class: 'stem', 'aria-hidden': 'true' });
      stem.append(el('i'));
      card.append(stem);
      cards.append(card);
      n._card = card;
    });
  }
  function noteIcon() {
    var s = svgEl('svg', { viewBox: '0 0 16 16', width: '16', height: '16' });
    s.append(svgEl('ellipse', { cx: '5', cy: '12', rx: '3.2', ry: '2.2', fill: 'currentColor', transform: 'rotate(-20 5 12)' }));
    s.append(svgEl('rect', { x: '7.4', y: '2', width: '1.5', height: '9.2', fill: 'currentColor' }));
    return s;
  }
  function paintCards() {
    if (!current || lane.hidden) return;
    var hitY = lane.clientHeight - 16;
    if (hitY < 40) return;
    filteredNotes().forEach(function (n) {
      var card = n._card;
      if (!card) return;
      if (card.classList.contains('is-hit')) return;
      var y = hitY - CARD_H - (n.t - songBeat) * PX;
      if (!keyCenterCache._ready) measureKeys();
      var center = keyCenterCache[n.p];
      if (center == null) center = lane.clientWidth / 2;
      var x = center - CARD_W / 2;
      card.style.zIndex = String(Math.max(1, 12 - Math.round(n.t)));
      card.dataset.x = String(Math.round(x));
      card.dataset.y = String(Math.round(y));
      card.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
      var stem = card.querySelector('.stem');
      var gap = hitY - (y + CARD_H);
      if (stem) {
        var h = gap > 0 && gap < 78 ? gap : 0;
        stem.style.height = h + 'px';
        stem.style.display = h > 2 ? 'block' : 'none';
      }
      var st = cardVisual(n);
      if (st === 'hit') {
        card.style.setProperty('--x', x + 'px');
        card.style.setProperty('--y', y + 'px');
        card.classList.add('is-hit');
        return;
      }
      card.classList.toggle('is-now', st === 'now');
      card.classList.toggle('is-miss', st === 'miss' || st === 'past');
    });
  }
  function cardVisual(n) {
    if (mode === 'listen') {
      if (songBeat > n.t + 0.22) return 'past';
      if (songBeat > n.t - 0.12) return 'now';
      return '';
    }
    var step = stepFor(n);
    if (!step) return '';
    if (step.status === 'hit') return 'hit';
    if (step.status === 'miss') return 'miss';
    if (focusStep() === step) return 'now';
    return '';
  }
  var keyCenterCache = {};
  function measureKeys() {
    if (!lane) return;
    var host = lane.getBoundingClientRect();
    if (!host.width) return;
    Object.keys(keyEls).forEach(function (m) {
      var box = keyEls[m].getBoundingClientRect();
      keyCenterCache[m] = box.left + box.width / 2 - host.left;
    });
    keyCenterCache._ready = true;
  }
  function paintCallout() {
    var focus = focusStep();
    var show = current && !lane.hidden && (mode === 'wait' || mode === 'play') && focus;
    if (show && mode === 'play' && songBeat < focus.t - 1.2) show = false;
    if (!show) { callout.hidden = true; return; }
    var text = calloutText(focus.notes);
    callout.hidden = false;
    if (callout.dataset.text !== text) {
      callout.dataset.text = text;
      callout.textContent = text;
    }
  }
  function calloutText(notes) {
    var ordered = notes.slice().sort(function (a, b) {
      if (a.h !== b.h) return a.h === 'R' ? -1 : 1;
      return b.p - a.p;
    });
    var letters = ordered.map(function (n) { return spell(n); });
    var unique = [];
    letters.forEach(function (L) { if (unique.indexOf(L) < 0) unique.push(L); });
    if (ordered.length === 1) return 'Play ' + letters[0] + '!';
    if (unique.length === 1) return 'Play both ' + unique[0] + 's!';
    return 'Play ' + unique.join(' + ') + '!';
  }

  /* ---------- letters and fingers ---------- */
  function buildSheet() {
    if (!current) { sheet.innerHTML = ''; return; }
    var width = Math.max(320, sheet.clientWidth - 36);
    var key = current.id + '|' + settings.level + '|' + effectiveHand() + '|' + settings.view + '|' + width;
    if (key === sheetKey && sheet.childElementCount) return;
    sheetKey = key;
    sheet.innerHTML = '';
    var paper = el('div', { class: 'paper' });
    var handMode = effectiveHand();
    var hands = handMode === 'both' ? ['R', 'L'] : [handMode];
    if (settings.view === 'letters' || settings.view === 'fingers') {
      paper.classList.add('sheet', settings.view === 'fingers' ? 'view-fingers' : 'view-letters');
      paper.append(el('p', { class: 'sheet-note', text: '1 is the thumb and 5 is the pinky. The highlighted note is the one to play.' }));
      hands.forEach(function (hand) {
        paper.append(el('h3', { text: hand === 'R' ? 'Right hand' : 'Left hand' }));
        paper.append(letterRow(hand));
      });
    } else {
      paper.append(el('p', { class: 'sheet-note', text: handMode === 'both' ? 'Treble staff is the right hand. Bass staff is the left hand. The glowing note is the one to play.' : 'The glowing note is the one to play.' }));
      var scroller = el('div', { class: 'staff-scroll' });
      staffSvg = makeStaff(current, {
        hands: handMode,
        ink: '#1c1915',
        paper: '#fffaf2',
        width: width,
        gap: 8
      });
      scroller.append(staffSvg);
      paper.append(scroller);
    }
    sheet.append(paper);
  }
  function letterRow(hand) {
    var meter = current.meter || 4;
    var notes = current.notes.filter(function (n) { return n.h === hand; })
      .sort(function (a, b) { return a.t - b.t || b.p - a.p; });
    var bars = barCount(current);
    var wrap = el('div', { class: 'measures' });
    for (var b = 0; b < bars; b++) {
      var box = el('div', { class: 'measure' });
      notes.forEach(function (n) {
        if (n.t < b * meter - 0.001 || n.t >= (b + 1) * meter - 0.001) return;
        var big = settings.view === 'fingers' ? String(n.f) : spell(n);
        var small = settings.view === 'fingers' ? spell(n) : String(n.f);
        var token = el('span', { class: 'token' + (darkInk(n.p) ? ' ink-dark' : '') });
        token.dataset.t = String(n.t);
        token.dataset.p = String(n.p);
        token.style.setProperty('--c', colorOf(n.p));
        token.append(el('span', { class: 'big', text: big }));
        token.append(el('span', { class: 'small', text: small }));
        box.append(token);
      });
      if (box.childElementCount) wrap.append(box);
    }
    return wrap;
  }
  function paintSheet() {
    if (sheet.hidden || !current) return;
    if (settings.view === 'staff') paintStaff();
    else paintTokens();
  }
  function paintTokens() {
    var focus = focusStep();
    var nodes = sheet.querySelectorAll('.token');
    nodes.forEach(function (node) {
      var t = Number(node.dataset.t);
      var step = null;
      for (var i = 0; i < steps.length; i++) {
        if (Math.abs(steps[i].t - t) < 0.001) { step = steps[i]; break; }
      }
      var now = false;
      if (mode === 'listen') now = t <= songBeat + 0.05 && songBeat < t + 0.9;
      else now = !!(focus && step === focus);
      node.classList.toggle('now', now);
      node.classList.toggle('done', !!(step && step.status === 'hit') || (mode !== 'listen' && step && step.status !== 'pending' && !now));
    });
    if (focus && focus.t !== lastFocusT && mode !== 'listen') {
      lastFocusT = focus.t;
      var currentNode = sheet.querySelector('.token.now');
      if (currentNode && currentNode.scrollIntoView) currentNode.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }
  function paintStaff() {
    if (!staffSvg) return;
    var focus = focusStep();
    staffSvg.querySelectorAll('.ev').forEach(function (g) {
      var t = Number(g.getAttribute('data-t'));
      var d = Number(g.getAttribute('data-d') || '1');
      var on = false;
      if (mode === 'listen') on = t <= songBeat + 0.04 && songBeat < t + d;
      else on = !!(focus && Math.abs(focus.t - t) < 0.001);
      var halo = g.querySelector('.halo');
      if (halo) halo.setAttribute('opacity', on ? '0.9' : '0');
    });
    if (focus && focus.t !== lastFocusT && mode !== 'listen') {
      lastFocusT = focus.t;
      var live = staffSvg.querySelector('.halo[opacity="0.9"]');
      if (live && live.parentNode && live.parentNode.scrollIntoView) {
        live.parentNode.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    }
  }

  /* ---------- staff notation ---------- */
  function makeStaff(song, opts) {
    var hands = opts.hands || 'both';
    var showR = hands !== 'L';
    var showL = hands !== 'R';
    var ink = opts.ink || '#111';
    var paper = opts.paper || '#fff';
    var width = opts.width || 740;
    var gap = opts.gap || 9;
    var meter = song.meter || 4;
    var bars = Math.max(1, Math.round(songEnd(song) / meter));
    var per = 4;
    var systems = Math.ceil(bars / per);
    var staffH = gap * 4;
    var between = showR && showL ? gap * 5.4 : 0;
    var topPad = opts.compact ? 16 : 30;
    var sysH = topPad + (showR ? staffH : 0) + between + (showL ? staffH : 0) + (opts.compact ? 12 : 22);
    var height = systems * sysH + 8;
    var left = 78;
    var inner = width - left - 10;
    var barW = inner / per;
    var svg = svgEl('svg', {
      viewBox: '0 0 ' + width + ' ' + height,
      width: String(width),
      height: String(height),
      role: 'img'
    });
    svg.setAttribute('aria-label', 'Staff for ' + song.title);
    svg.style.fontFamily = 'Nunito, "Trebuchet MS", sans-serif';

    for (var s = 0; s < systems; s++) {
      var yBase = 4 + s * sysH;
      var trebleTop = yBase + topPad;
      var trebleMid = trebleTop + gap * 2;
      var bassTop = showR ? trebleTop + staffH + between : yBase + topPad;
      var bassMid = bassTop + gap * 2;
      var yStaffTop = showR ? trebleTop : bassTop;
      var yStaffBot = showL ? bassTop + staffH : trebleTop + staffH;
      if (showR) staffLines(svg, left - 46, trebleTop, inner + 56, gap, ink);
      if (showL) staffLines(svg, left - 46, bassTop, inner + 56, gap, ink);
      if (showR) trebleClef(svg, left - 30, trebleMid, gap, ink);
      if (showL) bassClef(svg, left - 30, bassMid, gap, ink);
      if (showR && showL) brace(svg, left - 8, trebleTop, bassTop + staffH, ink);
      for (var b = 0; b < per; b++) {
        var barIndex = s * per + b;
        if (barIndex >= bars) break;
        var x = left + b * barW;
        vline(svg, x, yStaffTop, yStaffBot, ink, barIndex === 0 ? 1.6 : 1);
        svgText(svg, x + 3, yStaffTop - 5, String(barIndex + 1), 11, ink);
        if (showR) drawHand(svg, song, 'R', barIndex * meter, meter, x, barW, trebleMid, 'treble', gap, ink, paper);
        if (showL) drawHand(svg, song, 'L', barIndex * meter, meter, x, barW, bassMid, 'bass', gap, ink, paper);
        if (barIndex === bars - 1) {
          vline(svg, x + barW - 4, yStaffTop, yStaffBot, ink, 1.2);
          vline(svg, x + barW, yStaffTop, yStaffBot, ink, 3);
        }
      }
    }
    return svg;
  }
  function staffLines(svg, x, top, width, gap, ink) {
    for (var i = 0; i < 5; i++) hline(svg, x, top + i * gap, x + width, ink, 1);
  }
  function hline(svg, x1, y, x2, ink, w) {
    var ln = svgEl('line', { x1: x1, y1: y, x2: x2, y2: y, stroke: ink, 'stroke-width': w });
    svg.append(ln);
  }
  function vline(svg, x, y1, y2, ink, w) {
    svg.append(svgEl('line', { x1: x, y1: y1, x2: x, y2: y2, stroke: ink, 'stroke-width': w }));
  }
  function svgText(svg, x, y, str, size, ink) {
    var t = svgEl('text', { x: x, y: y, fill: ink, 'font-size': size, 'font-weight': '700' });
    t.textContent = str;
    svg.append(t);
  }
  function clefText(svg, x, baseline, size, glyph, ink) {
    var t = svgEl('text', {
      x: String(x),
      y: String(baseline),
      fill: ink,
      'font-family': '"Noto Music", sans-serif',
      'font-size': String(size),
      'text-anchor': 'middle'
    });
    t.textContent = glyph;
    svg.append(t);
  }
  function trebleClef(svg, x, midY, gap, ink) {
    // Noto Music G clef: the spiral sits 0.12 em above the baseline.
    var size = gap * 4.05;
    var gLine = midY + gap;
    clefText(svg, x, gLine + size * 0.12, size, '𝄞', ink);
  }
  function bassClef(svg, x, midY, gap, ink) {
    // The two dots straddle the F line, 0.646 em above the baseline.
    var size = gap * 4.55;
    var fLine = midY - gap;
    clefText(svg, x, fLine + size * 0.646, size, '𝄢', ink);
  }
  function brace(svg, x, y1, y2, ink) {
    var mid = (y1 + y2) / 2;
    var d = [
      'M', x, y1,
      'C', x - 10, y1 + 8, x - 16, mid - 18, x - 16, mid,
      'C', x - 16, mid + 18, x - 10, y2 - 8, x, y2
    ].join(' ');
    svg.append(svgEl('path', {
      d: d, fill: 'none', stroke: ink, 'stroke-width': 1.6, 'stroke-linecap': 'round'
    }));
  }
  function drawHand(svg, song, hand, barStart, meter, barX, barW, midY, clef, gap, ink, paper) {
    var barEnd = barStart + meter;
    var notes = song.notes.filter(function (n) {
      return n.h === hand && n.t >= barStart - 0.001 && n.t < barEnd - 0.001;
    }).sort(function (a, b) { return a.t - b.t || b.p - a.p; });
    var cursor = barStart;
    notes.forEach(function (n) {
      if (n.t > cursor + 0.02) {
        splitDur(cursor, n.t - cursor).forEach(function (r) {
          drawRest(svg, beatX(barX, barW, meter, r.t, barStart, r.d), midY, gap, r.d, ink);
        });
      }
      drawNote(svg, n, beatX(barX, barW, meter, n.t, barStart, n.d), midY, clef, gap, ink, paper);
      cursor = Math.max(cursor, n.t + n.d);
    });
    if (barEnd - cursor > 0.02) {
      splitDur(cursor, barEnd - cursor).forEach(function (r) {
        drawRest(svg, beatX(barX, barW, meter, r.t, barStart, r.d), midY, gap, r.d, ink);
      });
    }
  }
  function beatX(barX, barW, meter, t, barStart, dur) {
    if (dur >= 4) return barX + barW * 0.42;
    var beat = t - barStart;
    return barX + barW * 0.16 + (beat / meter) * (barW * 0.74);
  }
  function splitDur(start, dur) {
    var out = [];
    var t = start;
    var left = Math.round(dur * 1000) / 1000;
    while (left > 0.01) {
      var take = left >= 3.99 ? 4 : left >= 1.99 ? 2 : left >= 0.99 ? 1 : left;
      out.push({ t: Math.round(t * 1000) / 1000, d: take });
      t += take;
      left = Math.round((left - take) * 1000) / 1000;
    }
    return out;
  }
  function drawSharp(g, x, y, gap, ink) {
    var h = gap * 0.95;
    var w = gap * 0.38;
    var x0 = x - gap * 1.45;
    g.append(svgEl('line', { x1: x0, y1: y - h, x2: x0, y2: y + h, stroke: ink, 'stroke-width': 1.15 }));
    g.append(svgEl('line', { x1: x0 + w, y1: y - h, x2: x0 + w, y2: y + h, stroke: ink, 'stroke-width': 1.15 }));
    g.append(svgEl('line', { x1: x0 - gap * 0.16, y1: y - gap * 0.18, x2: x0 + w + gap * 0.16, y2: y - gap * 0.4, stroke: ink, 'stroke-width': 1.35 }));
    g.append(svgEl('line', { x1: x0 - gap * 0.16, y1: y + gap * 0.4, x2: x0 + w + gap * 0.16, y2: y + gap * 0.18, stroke: ink, 'stroke-width': 1.35 }));
  }
  function drawFlat(g, x, y, gap, ink) {
    var x0 = x - gap * 1.35;
    var h = gap * 1.15;
    g.append(svgEl('line', { x1: x0, y1: y - h, x2: x0, y2: y + gap * 0.35, stroke: ink, 'stroke-width': 1.2 }));
    g.append(svgEl('path', {
      d: 'M ' + x0 + ' ' + (y - gap * 0.15) + ' C ' + (x0 + gap * 0.7) + ' ' + (y - gap * 0.55) + ' ' + (x0 + gap * 0.7) + ' ' + (y + gap * 0.45) + ' ' + x0 + ' ' + (y + gap * 0.32),
      fill: 'none', stroke: ink, 'stroke-width': 1.2
    }));
  }
  function drawNote(svg, note, x, midY, clef, gap, ink, paper) {
    var midDia = clef === 'treble' ? dia(71) : dia(50);
    var steps = dia(note.p) - midDia;
    var y = midY - steps * (gap / 2);
    var g = svgEl('g', { class: 'ev' });
    g.setAttribute('data-t', String(note.t));
    g.setAttribute('data-d', String(note.d));
    g.setAttribute('data-p', String(note.p));
    if (Math.abs(steps) >= 6) {
      var dir = steps > 0 ? 1 : -1;
      for (var st = dir * 6; dir > 0 ? st <= steps + 0.01 : st >= steps - 0.01; st += dir * 2) {
        if (Math.abs(st) % 2 === 0) {
          var ly = midY - st * (gap / 2);
          g.append(svgEl('line', {
            x1: x - gap * 1.15, y1: ly, x2: x + gap * 1.15, y2: ly,
            stroke: ink, 'stroke-width': 1.2
          }));
        }
      }
    }
    var halo = svgEl('ellipse', {
      class: 'halo', cx: x, cy: y, rx: gap * 1.25, ry: gap * 1.05,
      fill: colorOf(note.p), opacity: '0'
    });
    g.append(halo);
    var kind = accidentalKind(note);
    if (kind === 'sharp') drawSharp(g, x, y, gap, ink);
    if (kind === 'flat') drawFlat(g, x, y, gap, ink);
    var filled = note.d < 2;
    var up = steps < 0;
    g.append(svgEl('ellipse', {
      cx: x, cy: y, rx: gap * 0.7, ry: gap * 0.48,
      transform: 'rotate(-18 ' + x + ' ' + y + ')',
      fill: filled ? ink : paper,
      stroke: ink,
      'stroke-width': filled ? '1' : '1.5'
    }));
    if (note.d < 4) {
      var sx = x + (up ? gap * 0.58 : -gap * 0.58);
      var sy = up ? y - gap * 3.25 : y + gap * 3.25;
      g.append(svgEl('line', { x1: sx, y1: y, x2: sx, y2: sy, stroke: ink, 'stroke-width': 1.4 }));
      if (note.d < 0.75) {
        var flagDir = up ? 1 : -1;
        g.append(svgEl('path', {
          d: 'M ' + sx + ' ' + sy + ' c ' + (gap * 0.85) + ' ' + (flagDir * gap * 0.1) + ' ' + (gap * 0.15) + ' ' + (flagDir * gap * 0.85) + ' ' + (-gap * 0.05) + ' ' + (flagDir * gap * 1.05),
          fill: 'none', stroke: ink, 'stroke-width': 1.25, 'stroke-linecap': 'round'
        }));
      }
    }
    if (Math.abs(note.d - 3) < 0.05 || Math.abs(note.d - 1.5) < 0.05 || Math.abs(note.d - 0.75) < 0.05) {
      var dotY = Math.abs(steps) % 2 === 0 ? y - gap * 0.45 : y;
      g.append(svgEl('circle', { cx: x + gap * 1.2, cy: dotY, r: gap * 0.14, fill: ink }));
    }
    svg.append(g);
  }
  function drawRest(svg, x, midY, gap, dur, ink) {
    var g = svgEl('g');
    if (dur >= 4) {
      g.append(svgEl('rect', {
        x: x - gap * 0.7, y: midY - gap, width: gap * 1.4, height: gap * 0.42, fill: ink
      }));
    } else if (dur >= 2) {
      g.append(svgEl('rect', {
        x: x - gap * 0.7, y: midY - gap * 0.42, width: gap * 1.4, height: gap * 0.42, fill: ink
      }));
    } else if (dur < 0.75) {
      g.append(svgEl('path', {
        d: 'M ' + x + ' ' + (midY - gap) + ' l ' + (gap * 0.7) + ' ' + (gap * 1.5),
        fill: 'none', stroke: ink, 'stroke-width': 1.4, 'stroke-linecap': 'round'
      }));
    } else {
      var d = [
        'M', x + gap * 0.15, midY - gap * 1.25,
        'l', -gap * 0.7, gap * 0.7,
        'l', gap * 0.75, gap * 0.45,
        'l', -gap * 0.7, gap * 0.55,
        'l', gap * 0.45, gap * 0.7
      ].join(' ');
      g.append(svgEl('path', {
        d: d, fill: 'none', stroke: ink,
        'stroke-width': Math.max(1.5, gap * 0.18),
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round'
      }));
    }
    svg.append(g);
  }

  /* ---------- print ---------- */
  function writtenHands(song) {
    var right = false;
    var left = false;
    song.notes.forEach(function (n) {
      if (n.h === 'R') right = true;
      if (n.h === 'L') left = true;
    });
    if (right && left) return 'both';
    return left ? 'L' : 'R';
  }
  function renderPrint(song) {
    var root = $('print-root');
    root.innerHTML = '';
    var article = el('article', { class: 'print-sheet' });
    article.append(el('p', { class: 'print-kicker', text: "Piano Club  ·  Mr. Johnson's Class" }));
    article.append(el('h1', { text: song.title }));
    article.append(el('p', { class: 'print-meta', text: (song.levelName || 'Medium') + '  ·  ' + (song.meter || 4) + '/4  ·  quarter note = ' + song.bpm }));
    article.append(el('p', { class: 'print-legend', text: 'The small number is the finger. 1 is the thumb and 5 is the pinky.' }));
    article.append(el('h2', { text: 'Letters and fingers' }));
    ['R', 'L'].forEach(function (hand) {
      if (!song.notes.some(function (n) { return n.h === hand; })) return;
      article.append(el('h3', { text: hand === 'R' ? 'Right hand' : 'Left hand' }));
      article.append(printLetters(song, hand));
    });
    article.append(el('h2', { text: 'Staff' }));
    var bars = barCount(song);
    var holder = el('div', { class: 'print-staff' });
    holder.append(makeStaff(song, {
      hands: writtenHands(song),
      ink: '#111',
      paper: '#fff',
      width: 740,
      gap: bars > 12 ? 6.5 : 8,
      compact: bars > 12
    }));
    article.append(holder);
    root.append(article);
  }
  function printLetters(song, hand) {
    var meter = song.meter || 4;
    var notes = song.notes.filter(function (n) { return n.h === hand; })
      .sort(function (a, b) { return a.t - b.t; });
    var bars = barCount(song);
    var wrap = el('div', { class: 'pletters' });
    for (var b = 0; b < bars; b++) {
      var meas = el('span', { class: 'pmeas' });
      notes.forEach(function (n) {
        if (n.t < b * meter - 0.001 || n.t >= (b + 1) * meter - 0.001) return;
        var token = el('span', { class: 'pnote', text: spell(n) });
        token.append(el('sub', { text: String(n.f) }));
        meas.append(token);
      });
      wrap.append(meas);
    }
    return wrap;
  }
  function printSong(song) {
    if (!song) return;
    renderPrint(song);
    window.setTimeout(function () { window.print(); }, 40);
  }

  /* ---------- screens ---------- */
  function starNodes(count, total) {
    var frag = document.createDocumentFragment();
    for (var i = 0; i < total; i++) frag.append(starSVG(i < count));
    return frag;
  }
  function starSVG(on) {
    var s = svgEl('svg', { viewBox: '0 0 24 24', class: 'star' + (on ? ' on' : '') });
    s.append(svgEl('path', {
      d: 'M12 2.5l2.7 5.5 6 .9-4.4 4.2 1 6L12 16.8 6.7 19.1l1-6L3.3 8.9l6-.9L12 2.5z',
      fill: on ? '#ffd447' : 'none',
      stroke: '#ffd447',
      'stroke-width': '1.6',
      'stroke-linejoin': 'round'
    }));
    return s;
  }
  function paintHeaderStars() {
    var box = $('stars');
    box.innerHTML = '';
    if (!current) { box.removeAttribute('aria-label'); return; }
    var best = starsFor(current.id, current.level || settings.level);
    box.append(starNodes(best, 3));
    box.setAttribute('aria-label', best ? ('Best score ' + best + ' of 3 stars') : 'No stars yet');
  }
  function renderLobby() {
    var grid = $('song-grid');
    grid.innerHTML = '';
    var stripes = { first: '#ffd447', christmas: '#e23b4a', hawaii: '#3c92ff', classical: '#b07cff', sing: '#3dce7a' };
    GROUPS.forEach(function (group) {
      var list = SONGS.filter(function (song) { return song.category === group.id; });
      if (!list.length) return;
      var block = el('section', { class: 'song-group' });
      block.append(el('h3', { text: group.title }));
      var wrap = el('div', { class: 'song-grid' });
      list.forEach(function (song) {
        var view = arrangement(song);
        var card = el('article', { class: 'song-card' });
        card.style.setProperty('--stripe', stripes[group.id] || '#ffd447');
        card.append(el('h2', { text: song.title }));
        card.append(el('p', { text: song.blurb }));
        card.append(el('p', { class: 'song-meta', text: view.levelName + '  ·  ' + barCount(view) + ' bars  ·  ' + song.bpm + ' bpm' }));
        var stars = el('div', { class: 'mini-stars' });
        stars.append(starNodes(starsFor(song.id, settings.level), 3));
        card.append(stars);
        var actions = el('div', { class: 'song-actions' });
        var watch = el('button', { type: 'button', class: 'pill blue watch', text: 'Watch' });
        watch.setAttribute('aria-label', 'Watch and listen to ' + song.title);
        watch.addEventListener('click', function () { openSong(song.id, 'watch'); });
        var play = el('button', { type: 'button', class: 'pill gold play', text: 'Play' });
        play.addEventListener('click', function () { openSong(song.id, 'play'); });
        var print = el('button', { type: 'button', class: 'pill ghost', text: 'Print' });
        print.addEventListener('click', function () { printSong(arrangement(song)); });
        actions.append(watch, play, print);
        card.append(actions);
        wrap.append(card);
      });
      block.append(wrap);
      grid.append(block);
    });
  }
  function openSong(id, how) {
    songDef = null;
    SONGS.forEach(function (s) { if (s.id === id) songDef = s; });
    if (!songDef) return;
    current = arrangement(songDef);
    titleEl.textContent = current.title;
    lobby.hidden = true;
    listenBtn.disabled = false;
    restartBtn.disabled = false;
    printBtn.disabled = false;
    if (how === 'watch') startListen();
    else restart();
    paintHeaderStars();
    paintHands();
    paintListen();
  }
  function showLobby() {
    clearTimeout(finishTimer);
    finishTimer = 0;
    clearDemo();
    mode = 'lobby';
    current = null;
    songDef = null;
    titleEl.textContent = 'Piano Club';
    lobby.hidden = false;
    lane.hidden = true;
    sheet.hidden = true;
    done.hidden = true;
    callout.hidden = true;
    listenBtn.disabled = true;
    if ($('practice')) $('practice').disabled = true;
    restartBtn.disabled = true;
    printBtn.disabled = true;
    progressBar.style.width = '0%';
    cardKey = '';
    cards.innerHTML = '';
    paintHeaderStars();
    paintListen();
    renderLobby();
    paintHands();
    paintTargets();
  }
  function applyView() {
    document.querySelectorAll('#views .view').forEach(function (b) {
      b.setAttribute('aria-checked', b.dataset.view === settings.view ? 'true' : 'false');
    });
    var playing = !!(current && mode !== 'lobby');
    lane.hidden = !(playing && settings.view === 'bubbles');
    sheet.hidden = !(playing && settings.view !== 'bubbles');
    if (playing && settings.view === 'bubbles') buildCards();
    if (playing && settings.view !== 'bubbles') buildSheet();
  }
  function showDone() {
    finishTimer = 0;
    if (!current || (mode !== 'wait' && mode !== 'play')) return;
    var earned = starCount();
    var prev = starsFor(current.id, current.level || settings.level);
    saveStars(current.id, current.level || settings.level, earned);
    saveSettings();
    mode = 'done';
    var headings = ['', 'You finished the song!', 'Great job!', 'Wonderful!'];
    $('done-title').textContent = headings[earned];
    var word = earned === 1 ? 'star' : 'stars';
    var extra = earned > prev ? ' New best!' : '';
    $('done-copy').textContent = earned + ' ' + word + ' on ' + current.title + ' (' + (current.levelName || 'Medium') + ').' + extra;
    var box = $('done-stars');
    box.innerHTML = '';
    box.append(starNodes(earned, 3));
    if (earned > 1) burst();
    done.hidden = false;
    paintHeaderStars();
    paintListen();
  }
  function burst() {
    var card = done.querySelector('.done-card');
    var colors = ['#ff5d9a', '#ffd447', '#3c92ff', '#3dce7a', '#ff8a1e'];
    for (var i = 0; i < 14; i++) {
      var bit = el('i', { class: 'confetti' });
      bit.style.left = (8 + Math.random() * 84) + '%';
      bit.style.background = colors[i % colors.length];
      bit.style.animationDelay = (Math.random() * 0.15) + 's';
      card.append(bit);
      (function (node) {
        window.setTimeout(function () { if (node.parentNode) node.remove(); }, 1400);
      })(bit);
    }
  }
  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { t.hidden = true; }, 1600);
  }
  function paintSpeed() {
    speedInput.value = String(settings.speed);
    speedInput.setAttribute('aria-valuenow', String(settings.speed));
    var bpm = current ? Math.round(current.bpm * settings.speed / 100) : 0;
    speedVal.textContent = settings.speed + '%' + (bpm ? '  ·  ' + bpm + ' bpm' : '');
  }
  function paintWait() {
    waitBtn.classList.toggle('on', settings.wait);
    waitBtn.setAttribute('aria-pressed', settings.wait ? 'true' : 'false');
    waitLabel.textContent = settings.wait ? 'Wait Mode: ON' : 'Wait Mode: OFF';
  }
  function paintHands() {
    var allowLeft = !current || hasLeft();
    document.querySelectorAll('#hands button').forEach(function (b) {
      var off = !allowLeft && b.dataset.hand !== 'R';
      b.disabled = off;
      b.setAttribute('aria-checked', effectiveHand() === b.dataset.hand ? 'true' : 'false');
    });
  }
  function paintLevels() {
    document.querySelectorAll('#levels button').forEach(function (b) {
      b.setAttribute('aria-checked', b.dataset.level === settings.level ? 'true' : 'false');
    });
  }
  function setLevel(level) {
    if (level !== 'easy' && level !== 'medium' && level !== 'hard') return;
    settings.level = level;
    saveSettings();
    paintLevels();
    if (songDef && mode !== 'lobby') {
      current = arrangement(songDef);
      if (mode === 'listen') startListen();
      else if (mode === 'ready') parkReady();
      else restart();
    } else if (mode === 'lobby') renderLobby();
    paintHands();
  }
  function paintListen() {
    var on = mode === 'listen';
    listenBtn.textContent = on ? 'Stop' : 'Watch & Listen';
    listenBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    var practice = $('practice');
    if (practice) practice.disabled = !current || mode === 'lobby';
  }
  function paintProgress() {
    if (!steps.length || mode === 'lobby') { progressBar.style.width = '0%'; return; }
    var doneN = steps.filter(function (s) { return s.status !== 'pending'; }).length;
    progressBar.style.width = (doneN / steps.length * 100) + '%';
  }

  /* ---------- wiring ---------- */
  $('songs-btn').addEventListener('click', showLobby);
  $('practice').addEventListener('click', function () {
    if (!current) return;
    restart();
  });
  listenBtn.addEventListener('click', function () {
    if (!current) return;
    if (mode === 'listen') stopListen(true);
    else startListen();
  });
  restartBtn.addEventListener('click', function () { if (current) restart(); });
  printBtn.addEventListener('click', function () { if (current) printSong(current); });
  $('again').addEventListener('click', function () { if (current) restart(); });
  $('another').addEventListener('click', showLobby);
  waitBtn.addEventListener('click', function () {
    settings.wait = !settings.wait;
    saveSettings();
    paintWait();
    if (mode === 'wait' && !settings.wait) mode = 'play';
    else if (mode === 'play' && settings.wait) mode = 'wait';
  });
  speedInput.addEventListener('input', function () {
    settings.speed = Number(speedInput.value);
    if (mode === 'listen') {
      songBeat = demoBeatNow();
      armDemoClock();
      demoList.forEach(function (v) { killVoice(v); });
      demoList = [];
      if (current) current.notes.forEach(function (n) { if (n.t > songBeat + 0.03) n._demo = false; });
    } else anchorAt(songBeat);
    saveSettings();
    paintSpeed();
  });
  document.querySelectorAll('#hands button').forEach(function (b) {
    b.addEventListener('click', function () {
      if (b.disabled) return;
      settings.hand = b.dataset.hand;
      saveSettings();
      paintHands();
      if (current && mode !== 'lobby') {
        if (mode === 'listen') startListen();
        else if (mode === 'ready') parkReady();
        else restart();
      }
    });
  });
  document.querySelectorAll('#levels button').forEach(function (b) {
    b.addEventListener('click', function () { setLevel(b.dataset.level); });
  });
  document.querySelectorAll('#views .view').forEach(function (b) {
    b.addEventListener('click', function () {
      settings.view = b.dataset.view;
      saveSettings();
      sheetKey = '';
      applyView();
    });
  });
  $('full').addEventListener('click', function () {
    if (!document.fullscreenElement) {
      var root = document.documentElement;
      if (root.requestFullscreen) root.requestFullscreen();
    } else if (document.exitFullscreen) document.exitFullscreen();
  });
  $('help-btn').addEventListener('click', function () {
    var help = $('help');
    if (help.showModal) help.showModal();
  });
  $('help-close').addEventListener('click', function () { $('help').close(); });
  $('midi').addEventListener('click', function () { connectMidi(true); });
  window.addEventListener('beforeprint', function () {
    if (current) renderPrint(current);
  });
  window.addEventListener('resize', function () {
    sheetKey = '';
    keyCenterCache._ready = false;
    measureKeys();
    if (current && settings.view !== 'bubbles' && mode !== 'lobby') buildSheet();
  });

  function frame(now) {
    var dt = Math.min(0.25, (now - frame.last) / 1000 || 0);
    frame.last = now;
    tick(dt);
    paintCards();
    paintCallout();
    paintTargets();
    paintSheet();
    paintProgress();
    paintSpeed();
    requestAnimationFrame(frame);
  }
  frame.last = performance.now();

  function boot() {
    callout.setAttribute('aria-live', 'polite');
    speedInput.value = String(settings.speed);
    paintWait();
    paintLevels();
    paintHands();
    paintListen();
    paintSpeed();
    applyView();
    buildKeyboard();
    renderLobby();
    showLobby();
    connectMidi(false);
    requestAnimationFrame(frame);
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(function () {
        return navigator.serviceWorker.ready;
      }).then(function () {
        var status = $('offline-status');
        if (status) status.textContent = 'Saved on this computer. It will work offline.';
      }).catch(function () {
        var status = $('offline-status');
        if (status) status.textContent = 'Open this page from the class website once, then it works offline.';
      });
    }
  }

  window.__piano = {
    state: function () {
      var focus = focusStep();
      return {
        mode: mode,
        song: current && current.id,
        beat: songBeat,
        hits: hits,
        mistakes: mistakes,
        steps: steps.length,
        view: settings.view,
        hand: effectiveHand(),
        level: settings.level,
        wait: settings.wait,
        focus: focus ? { t: focus.t, status: focus.status, notes: focus.notes.map(function (n) { return n.p; }) } : null,
        waiting: mode === 'wait' && !!focus && songBeat >= focus.t - 0.02 && focus.status === 'pending'
      };
    }
  };

  boot();
})();
