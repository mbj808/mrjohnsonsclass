/* Beat Studio
   Eight tracks, a drum grid, and live keyboard recording for piano club.
   Sounds are scheduled on the AudioContext clock. A short timer only
   wakes the scheduler; it does not keep the beat.
*/
(function () {
  'use strict';

  var CURRENT_KEY = 'beat-studio-current-v1';
  var SLOTS_KEY = 'beat-studio-slots-v1';
  var HELP_KEY = 'beat-studio-help-seen';
  var COLORS = ['#ff5d73', '#2de2c8', '#ffb020', '#7aa2ff', '#c084fc', '#3dffb0', '#ff8a3d', '#ff8ad4'];
  var DRUM_KEYS = { a: 'kick', s: 'snare', d: 'hat', f: 'openhat', g: 'clap', h: 'tom', j: 'rim', k: 'cymbal' };
  var KEYMAP = { a: 0, w: 1, s: 2, e: 3, d: 4, f: 5, t: 6, g: 7, y: 8, h: 9, u: 10, j: 11, k: 12, o: 13, l: 14, p: 15, ';': 16, "'": 17 };
  var GM_DRUMS = {
    35: 'kick', 36: 'kick', 38: 'snare', 40: 'snare', 42: 'hat', 44: 'hat', 46: 'openhat',
    39: 'clap', 45: 'tom', 47: 'tom', 48: 'tom', 50: 'tom', 37: 'rim',
    49: 'cymbal', 51: 'cymbal', 52: 'cymbal', 55: 'cymbal', 57: 'cymbal'
  };
  var WHITE = { 0: 1, 2: 1, 4: 1, 5: 1, 7: 1, 9: 1, 11: 1 };
  var AHEAD = 0.16;

  var project = null;
  var undoStack = [];
  var redoStack = [];
  var ctx = null;
  var mix = null;
  var nodes = {};
  var phase = 'idle';
  var writing = false;
  var nextTime = 0;
  var step = 0;
  var cycle = 0;
  var countStep = 0;
  var timer = 0;
  var anchorTime = 0;
  var anchorStep = 0;
  var anchorSp = 0.15;
  var anchorOk = false;
  var finishAt = 0;
  var clicks = [];
  var held = new Map();
  var keysDown = new Set();
  var pedal = false;
  var keyBase = 60;
  var takeMarked = false;
  var armId = '';
  var armUntil = 0;
  var toastText = '';
  var toastUntil = 0;
  var lastStep = -1;
  var playerSig = '';
  var saveTimer = 0;
  var midiAccess = null;
  var slotArm = '';

  function $(id) { return document.getElementById(id); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function noteName(n) {
    var names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
    return names[((n % 12) + 12) % 12] + (Math.floor(n / 12) - 1);
  }
  function emptyPattern() {
    var p = {};
    BeatEngine.DRUMS.forEach(function (d) { p[d.id] = []; });
    return p;
  }
  function totalSteps(data) {
    data = data || project;
    return data.bars * 16;
  }
  function sp() { return (60 / project.bpm) / 4; }
  function loopBarIndex(data) {
    data = data || project;
    var bars = data.bars === 8 ? 8 : 4;
    var n = Math.round(Number(data.loopBar));
    if (!(n >= 0)) n = 0;
    if (n >= bars) n = bars - 1;
    return n;
  }
  function regionStart(data) {
    data = data || project;
    if (!data.barLoop) return 0;
    return loopBarIndex(data) * 16;
  }
  function regionLength(data) {
    data = data || project;
    if (!data.barLoop) return totalSteps(data);
    return 16;
  }
  function regionRepeats(data) {
    data = data || project;
    return !!(data.loop || data.barLoop);
  }

  function quantizePos(pos, snap, total) {
    var q = pos;
    if (snap === 8) q = Math.round(pos / 2) * 2;
    else if (snap === 16) q = Math.round(pos);
    else q = Math.round(pos * 4) / 4;
    if (q < 0) q = 0;
    if (q >= total) q = 0;
    return q;
  }
  function quantizeDur(dur, snap, total, start) {
    var q;
    if (snap === 8) q = Math.round(dur / 2) * 2;
    else if (snap === 16) q = Math.round(dur);
    else q = Math.round(dur * 4) / 4;
    var min = snap === 8 ? 2 : snap === 16 ? 1 : 0.25;
    if (!(q > 0) || q < min) q = min;
    if (start + q > total) q = total - start;
    if (q < 0.2) q = Math.max(0, total - start);
    return q;
  }
  function isAudible(track, tracks) {
    if (track.mute) return false;
    var anySolo = false;
    var i;
    for (i = 0; i < tracks.length; i++) if (tracks[i].solo) anySolo = true;
    if (anySolo) return !!track.solo;
    return true;
  }
  function drumForMidi(note) {
    if (GM_DRUMS[note]) return GM_DRUMS[note];
    var pc = ((note % 12) + 12) % 12;
    var map = { 0: 'kick', 2: 'snare', 4: 'hat', 5: 'openhat', 7: 'clap', 9: 'tom', 11: 'rim' };
    return map[pc] || 'cymbal';
  }

  function makeTrack(id, name, type, preset, color, volume) {
    return {
      id: id, name: name, color: color, type: type, preset: preset,
      volume: volume, mute: false, solo: false, pattern: emptyPattern(), notes: []
    };
  }
  function freshProject() {
    return {
      v: 1,
      name: 'My Song',
      bpm: 90,
      bars: 4,
      loop: true,
      metro: false,
      snap: 16,
      barLoop: false,
      loopBar: 0,
      selected: 1,
      nextId: 5,
      tracks: [
        makeTrack(1, 'Drums', 'drums', 'Drums', COLORS[0], 0.9),
        makeTrack(2, 'Keys', 'inst', 'Organ', COLORS[1], 0.8),
        makeTrack(3, 'Bass', 'inst', 'Bass', COLORS[2], 0.85),
        makeTrack(4, 'Melody', 'inst', 'Bells', COLORS[3], 0.8)
      ]
    };
  }
  function capture(src) {
    src = src || project;
    return {
      v: 1,
      name: (src.name || 'My Song').slice(0, 40),
      bpm: clamp(Math.round(src.bpm), 60, 160),
      bars: src.bars === 8 ? 8 : 4,
      loop: !!src.loop,
      metro: !!src.metro,
      snap: src.snap === 8 ? 8 : src.snap === 0 ? 0 : 16,
      barLoop: !!src.barLoop,
      loopBar: (function () {
        var bars = src.bars === 8 ? 8 : 4;
        var n = Math.round(Number(src.loopBar));
        if (!(n >= 0)) n = 0;
        if (n >= bars) n = bars - 1;
        return n;
      })(),
      selected: src.selected,
      nextId: src.nextId || 1,
      tracks: src.tracks.map(function (t) {
        var pattern = emptyPattern();
        BeatEngine.DRUMS.forEach(function (d) {
          pattern[d.id] = (t.pattern && t.pattern[d.id] ? t.pattern[d.id] : []).slice();
        });
        return {
          id: t.id,
          name: String(t.name || 'Track').slice(0, 24),
          color: t.color,
          type: t.type === 'drums' ? 'drums' : 'inst',
          preset: t.type === 'drums' ? 'Drums' : (BeatEngine.presetByName(t.preset).name),
          volume: clamp(Number(t.volume) || 0, 0, 1),
          mute: !!t.mute,
          solo: !!t.solo,
          pattern: pattern,
          notes: (t.notes || []).map(function (n) {
            return { id: n.id, pitch: n.pitch, vel: n.vel, start: n.start, dur: n.dur };
          })
        };
      })
    };
  }
  function normalize(data) {
    if (!data || data.v !== 1 || !data.tracks || !data.tracks.length) return null;
    var next = capture(data);
    if (next.tracks.length > 8) next.tracks = next.tracks.slice(0, 8);
    var ids = {};
    next.tracks.forEach(function (t, i) {
      if (!t.id || ids[t.id]) t.id = i + 1;
      ids[t.id] = true;
      if (COLORS.indexOf(t.color) < 0) t.color = COLORS[i % COLORS.length];
      t.notes = t.notes.filter(function (n) {
        return n && n.pitch >= 0 && n.pitch <= 127 && n.dur > 0 && n.start >= 0 && n.start < 128;
      });
      BeatEngine.DRUMS.forEach(function (d) {
        t.pattern[d.id] = t.pattern[d.id].filter(function (s) { return s >= 0 && s < 128; });
      });
    });
    if (!ids[next.selected]) next.selected = next.tracks[0].id;
    var maxId = next.nextId;
    next.tracks.forEach(function (t) {
      if (t.id >= maxId) maxId = t.id + 1;
      t.notes.forEach(function (n) { if (n.id >= maxId) maxId = n.id + 1; });
    });
    next.nextId = maxId;
    return next;
  }
  function trackById(id) {
    var i;
    for (i = 0; i < project.tracks.length; i++) if (project.tracks[i].id === id) return project.tracks[i];
    return null;
  }
  function selectedTrack() { return trackById(project.selected) || project.tracks[0]; }
  function firstDrumTrack() {
    var i;
    for (i = 0; i < project.tracks.length; i++) if (project.tracks[i].type === 'drums') return project.tracks[i];
    return null;
  }
  function hasHit(track, drum, stepIndex) {
    var list = track.pattern && track.pattern[drum];
    return !!(list && list.indexOf(stepIndex) >= 0);
  }
  function addHit(track, drum, stepIndex) {
    if (!track.pattern[drum]) track.pattern[drum] = [];
    if (track.pattern[drum].indexOf(stepIndex) < 0) track.pattern[drum].push(stepIndex);
  }
  function removeHit(track, drum, stepIndex) {
    track.pattern[drum] = (track.pattern[drum] || []).filter(function (s) { return s !== stepIndex; });
  }
  function hasMusic(data) {
    data = data || project;
    return data.tracks.some(function (t) {
      if (t.notes && t.notes.length) return true;
      return BeatEngine.DRUMS.some(function (d) { return t.pattern[d.id] && t.pattern[d.id].length; });
    });
  }

  function toast(text) {
    toastText = text;
    toastUntil = performance.now() + 2400;
    $('position').textContent = text;
  }
  function confirmArm(id) {
    var now = Date.now();
    if (armId === id && now < armUntil) {
      armId = '';
      return true;
    }
    armId = id;
    armUntil = now + 2500;
    return false;
  }
  function checkpoint() {
    undoStack.push(JSON.stringify(capture()));
    if (undoStack.length > 60) undoStack.shift();
    redoStack = [];
    paintHistory();
  }
  function applyState(data) {
    var next = normalize(data);
    if (!next) return;
    project = next;
    if (mix) {
      syncNodes();
      project.tracks.forEach(function (t) {
        if (nodes[t.id] && t.type === 'inst') nodes[t.id].inst.setPreset(t.preset);
        applyGain(t);
      });
    }
    if (document.activeElement !== $('song-name')) $('song-name').value = project.name;
    paint();
    saveSoon();
  }
  function undoAct() {
    if (!undoStack.length) return;
    redoStack.push(JSON.stringify(capture()));
    takeMarked = false;
    applyState(JSON.parse(undoStack.pop()));
    toast('Undid that.');
  }
  function redoAct() {
    if (!redoStack.length) return;
    undoStack.push(JSON.stringify(capture()));
    takeMarked = false;
    applyState(JSON.parse(redoStack.pop()));
    toast('Redid that.');
  }

  function saveSoon() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveCurrent, 250);
  }
  function saveCurrent() {
    try { localStorage.setItem(CURRENT_KEY, JSON.stringify(capture())); } catch (err) { /* private mode */ }
  }
  function loadCurrent() {
    try {
      var raw = localStorage.getItem(CURRENT_KEY);
      if (!raw) return null;
      return normalize(JSON.parse(raw));
    } catch (err) { return null; }
  }
  function readSlots() {
    var data = { slots: [null, null, null, null] };
    try {
      var raw = localStorage.getItem(SLOTS_KEY);
      if (raw) data = JSON.parse(raw);
    } catch (err) { /* ignore */ }
    if (!data.slots || data.slots.length !== 4) data.slots = [null, null, null, null];
    return data;
  }
  function writeSlots(data) {
    try { localStorage.setItem(SLOTS_KEY, JSON.stringify(data)); } catch (err) {
      toast('This browser could not store the song.');
    }
  }

  function ensureAudio() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) {
      ctx = new AC({ latencyHint: 'interactive' });
      mix = BeatEngine.createMix(ctx, ctx.destination);
      project.tracks.forEach(function (t) { nodesFor(t); });
    }
    if (ctx.state !== 'running') {
      var pending = ctx.resume();
      if (pending && pending.then) pending.then(hideUnlock);
    }
    if (ctx.state === 'running') hideUnlock();
    return ctx;
  }
  function hideUnlock() { $('unlock').hidden = true; }
  function nodesFor(track) {
    if (!mix) return null;
    if (!nodes[track.id]) {
      nodes[track.id] = { inst: mix.createInstrument(), kit: mix.createDrums() };
      nodes[track.id].inst.setPreset(track.preset === 'Drums' ? 'Organ' : track.preset);
    }
    applyGain(track);
    return nodes[track.id];
  }
  function applyGain(track) {
    var n = nodes[track.id];
    if (!n || !ctx) return;
    var hear = isAudible(track, project.tracks) ? track.volume : 0;
    var now = ctx.currentTime;
    var instGain = track.type === 'inst' ? hear : 0;
    var drumGain = track.type === 'drums' ? hear : 0;
    n.inst.output.gain.setTargetAtTime(instGain, now, 0.015);
    n.kit.output.gain.setTargetAtTime(drumGain, now, 0.015);
  }
  function applyAllGains() {
    project.tracks.forEach(function (track) {
      var hear = isAudible(track, project.tracks);
      var was = track._hear;
      track._hear = hear;
      applyGain(track);
      if (was && !hear && nodes[track.id]) {
        nodes[track.id].inst.panic();
        nodes[track.id].kit.panic();
      }
    });
  }
  function syncNodes() {
    var live = {};
    project.tracks.forEach(function (t) { live[t.id] = true; });
    Object.keys(nodes).forEach(function (id) {
      if (!live[id]) {
        nodes[id].inst.panic();
        nodes[id].kit.panic();
        delete nodes[id];
      }
    });
    if (mix) project.tracks.forEach(function (t) { nodesFor(t); });
  }

  function musicalAt(time) {
    if (!anchorOk || !anchorSp) return null;
    return anchorStep + (time - anchorTime) / anchorSp;
  }
  function loopPos(time) {
    var m = musicalAt(time);
    if (m == null) return null;
    var length = regionLength();
    var origin = regionStart();
    if (!regionRepeats()) {
      if (m < 0) return origin;
      if (m >= length) return origin + length - 0.0001;
      return origin + m;
    }
    var w = m % length;
    if (w < 0) w += length;
    return origin + w;
  }
  function currentCycle(time) {
    var m = musicalAt(time);
    if (m == null) return 0;
    return Math.max(0, Math.floor(m / regionLength()));
  }
  function playheadFraction() {
    if (!ctx || !anchorOk || phase === 'idle' || phase === 'countin') return -1;
    var length = regionLength();
    var origin = regionStart();
    var total = totalSteps();
    var m = anchorStep + (ctx.currentTime - anchorTime) / anchorSp;
    if (regionRepeats()) {
      m = m % length;
      if (m < 0) m += length;
    } else if (m >= length) return Math.min(1, (origin + length) / total);
    else if (m < 0) return origin / total;
    return (origin + m) / total;
  }

  function clearBorn() {
    project.tracks.forEach(function (t) {
      t.punch = {};
      (t.notes || []).forEach(function (n) { n.born = null; });
    });
  }
  function setPunch(track, drum, stepIndex, cycleIndex) {
    if (!track.punch) track.punch = {};
    if (!track.punch[drum]) track.punch[drum] = {};
    track.punch[drum][stepIndex] = cycleIndex;
  }
  function punchOf(track, drum, stepIndex) {
    if (!track.punch || !track.punch[drum]) return null;
    var v = track.punch[drum][stepIndex];
    return v == null ? null : v;
  }
  function markTake() {
    if (takeMarked) return;
    checkpoint();
    takeMarked = true;
  }

  function fireStep(stepIndex, time, cycleIndex) {
    var origin = regionStart();
    var length = regionLength();
    var winEnd = origin + length;
    anchorTime = time;
    anchorStep = cycleIndex * length + (stepIndex - origin);
    anchorSp = sp();
    anchorOk = true;
    var total = totalSteps();
    var stepDur = anchorSp;
    var events = [];
    project.tracks.forEach(function (track) {
      var audible = isAudible(track, project.tracks);
      if (track.type === 'drums') {
        if (!audible) return;
        BeatEngine.DRUMS.forEach(function (d) {
          if (!hasHit(track, d.id, stepIndex)) return;
          var born = punchOf(track, d.id, stepIndex);
          if (born != null && cycleIndex <= born) return;
          events.push({ t: time, kind: 'drum', track: track, drum: d.id });
        });
        return;
      }
      (track.notes || []).forEach(function (note) {
        if (note.start < origin || note.start >= winEnd) return;
        if (note.born != null && cycleIndex <= note.born) return;
        var end = note.start + note.dur;
        if (audible && note.start >= stepIndex && note.start < stepIndex + 1) {
          events.push({ t: time + (note.start - stepIndex) * stepDur, kind: 'on', track: track, note: note });
        }
        if (end < winEnd && end >= stepIndex && end < stepIndex + 1) {
          events.push({ t: time + (end - stepIndex) * stepDur, kind: 'off', track: track, note: note });
        }
        if (stepIndex === origin && cycleIndex > 0 && end >= winEnd - 0.001) {
          events.push({ t: time, kind: 'off', track: track, note: note });
        }
      });
    });
    if (!project.loop && !project.barLoop && stepIndex === total - 1) {
      project.tracks.forEach(function (track) {
        if (track.type !== 'inst') return;
        (track.notes || []).forEach(function (note) {
          if (note.start + note.dur >= total - 0.001) {
            events.push({ t: time + stepDur, kind: 'off', track: track, note: note });
          }
        });
      });
    }
    events.sort(function (a, b) {
      if (a.t !== b.t) return a.t - b.t;
      if (a.kind === b.kind) return 0;
      return a.kind === 'off' ? -1 : 1;
    });
    events.forEach(function (ev) {
      var n = nodesFor(ev.track);
      if (!n) return;
      if (ev.kind === 'drum') n.kit.hit(ev.drum, ev.t, 108);
      else if (ev.kind === 'on') n.inst.noteOn(ev.note.pitch, ev.note.vel || 100, ev.t, 'seq', ev.note.id);
      else n.inst.noteOff(ev.note.pitch, ev.t, 'seq', ev.note.id);
    });
    if (project.metro && stepIndex % 4 === 0) mix.click(time, stepIndex % 16 === 0);
  }

  function scheduler() {
    if (!ctx || (phase !== 'countin' && phase !== 'play' && phase !== 'record')) return;
    var horizon = ctx.currentTime + AHEAD;
    var guard = 0;
    while (nextTime < horizon && guard < 48) {
      guard++;
      if (phase === 'countin') {
        if (countStep >= 0) {
          phase = 'record';
          step = regionStart();
          cycle = 0;
          held.forEach(function (h) {
            if (h.pos == null) { h.pos = regionStart(); h.cycle = 0; }
          });
          continue;
        }
        if (countStep % 4 === 0) {
          var label = 5 + countStep / 4;
          clicks.push({ time: nextTime, label: label });
          mix.click(nextTime, label === 1);
        }
        nextTime += sp();
        countStep++;
        continue;
      }
      if (phase !== 'play' && phase !== 'record') break;
      fireStep(step, nextTime, cycle);
      nextTime += sp();
      step++;
      if (step >= regionStart() + regionLength()) {
        if (regionRepeats()) {
          step = regionStart();
          cycle++;
        } else {
          finishAt = nextTime;
          phase = 'ending';
          break;
        }
      }
    }
    if (phase === 'countin' || phase === 'play' || phase === 'record') timer = setTimeout(scheduler, 25);
  }

  function startTransport(mode) {
    clearTimeout(timer);
    if (mix) mix.panic();
    clearBorn();
    held.forEach(function (h, pitch) {
      h.pos = null;
      var liveTrack = trackById(h.trackId);
      if (liveTrack && liveTrack.type === 'inst') {
        var liveNodes = nodesFor(liveTrack);
        if (liveNodes) liveNodes.inst.noteOn(pitch, h.vel, ctx.currentTime, 'live');
      }
    });
    nextTime = ctx.currentTime + 0.08;
    anchorOk = false;
    clicks = [];
    finishAt = 0;
    takeMarked = false;
    writing = mode === 'record';
    var begin = regionStart();
    if (mode === 'record') {
      phase = 'countin';
      countStep = -16;
      step = begin;
      cycle = 0;
    } else {
      phase = 'play';
      step = begin;
      cycle = 0;
    }
    scheduler();
    paint();
  }
  function readyAudio(fn) {
    var c = ensureAudio();
    if (!c) { toast('This browser cannot play sound.'); return; }
    if (c.state === 'running') fn();
    else c.resume().then(fn).catch(function () { toast('Tap the page, then press Play.'); });
  }
  function onPlay() {
    var time = ctx ? ctx.currentTime : 0;
    if (writing) Array.from(held.keys()).forEach(function (p) { releaseOne(p, time); });
    writing = false;
    readyAudio(function () { startTransport('play'); });
  }
  function onStop() {
    var time = ctx ? ctx.currentTime : 0;
    if (writing) Array.from(held.keys()).forEach(function (p) { releaseOne(p, time); });
    else held.clear();
    keysDown.clear();
    writing = false;
    phase = 'idle';
    clearTimeout(timer);
    anchorOk = false;
    clicks = [];
    finishAt = 0;
    if (mix) mix.panic();
    clearBorn();
    paint();
  }
  function onRecord() {
    if (phase === 'countin') return;
    if (phase === 'record') {
      writing = false;
      phase = 'play';
      paint();
      toast('Recording stopped. The song keeps playing.');
      return;
    }
    var track = selectedTrack();
    readyAudio(function () {
      startTransport('record');
      toast(track.type === 'drums'
        ? 'Count 1 2 3 4, then tap the drums.'
        : 'Count 1 2 3 4, then play ' + track.name + '.');
    });
  }

  function commitNote(track, pitch, vel, startPos, endTime, born) {
    var endPos = loopPos(endTime);
    if (endPos == null || startPos == null) return;
    var origin = regionStart();
    var length = regionLength();
    var dur = endPos - startPos;
    if (regionRepeats() && dur < -0.05) dur += length;
    if (dur < 0) return;
    if (dur > length) dur = length - (startPos - origin);
    var local = quantizePos(startPos - origin, project.snap, length);
    var qdur = quantizeDur(dur, project.snap, length, local);
    var start = origin + local;
    if (!(qdur > 0)) return;
    markTake();
    var existing = null;
    track.notes.forEach(function (n) {
      if (n.pitch === pitch && Math.abs(n.start - start) < 0.05) existing = n;
    });
    if (existing) {
      existing.dur = Math.max(existing.dur, qdur);
      existing.vel = Math.max(existing.vel || 0, vel);
      existing.born = born;
    } else {
      track.notes.push({ id: project.nextId++, pitch: pitch, vel: vel, start: start, dur: qdur, born: born });
    }
    paintDetail();
    paintArrange();
    saveSoon();
  }
  function releaseOne(pitch, time) {
    var h = held.get(pitch);
    if (!h) return;
    held.delete(pitch);
    var track = trackById(h.trackId);
    if (track && track.type === 'inst' && nodes[track.id]) nodes[track.id].inst.noteOff(pitch, time, 'live');
    if (h.pos != null && writing && track && track.type === 'inst') commitNote(track, pitch, h.vel, h.pos, time, h.cycle);
    paintKeys();
  }
  function noteDown(pitch, vel) {
    if (dialogOpen()) return;
    var track = selectedTrack();
    if (!track) return;
    ensureAudio();
    if (track.type === 'drums') {
      playDrum(drumForMidi(pitch), vel);
      return;
    }
    if (held.has(pitch)) return;
    if (!isAudible(track, project.tracks)) { toast(track.name + ' is muted.'); return; }
    var time = ctx.currentTime;
    var h = { vel: vel, pos: null, cycle: 0, trackId: track.id, waiting: false };
    if (writing && phase === 'record' && anchorOk) {
      h.pos = loopPos(time);
      h.cycle = currentCycle(time);
    }
    held.set(pitch, h);
    var n = nodesFor(track);
    if (n) n.inst.noteOn(pitch, vel, time, 'live');
    paintKeys();
  }
  function noteUp(pitch) {
    var h = held.get(pitch);
    if (!h) return;
    if (pedal) { h.waiting = true; return; }
    releaseOne(pitch, ctx ? ctx.currentTime : 0);
  }
  function setPedal(down) {
    pedal = down;
    if (down) return;
    var time = ctx ? ctx.currentTime : 0;
    Array.from(held.keys()).forEach(function (pitch) {
      var h = held.get(pitch);
      if (h && h.waiting) releaseOne(pitch, time);
    });
  }
  function playDrum(id, vel, track, write) {
    if (!track) track = selectedTrack();
    if (write == null) write = true;
    if (!track || track.type !== 'drums') return;
    ensureAudio();
    if (!isAudible(track, project.tracks)) { toast(track.name + ' is muted.'); return; }
    var n = nodesFor(track);
    var time = ctx ? ctx.currentTime : 0;
    if (n) n.kit.hit(id, time, vel || 110);
    var pad = document.querySelector('#pads .pad[data-drum="' + id + '"]');
    if (pad) {
      pad.classList.add('on');
      setTimeout(function () { pad.classList.remove('on'); }, 90);
    }
    if (!(write && writing && anchorOk && track.id === selectedTrack().id)) return;
    var pos = loopPos(time);
    if (pos == null) return;
    var snap = project.snap === 8 ? 8 : 16;
    var origin = regionStart();
    var stepIndex = quantizePos(pos - origin, snap, regionLength()) + origin;
    markTake();
    addHit(track, id, stepIndex);
    setPunch(track, id, stepIndex, currentCycle(time));
    paintDetail();
    paintArrange();
    saveSoon();
  }
  function onCell(track, drum, stepIndex) {
    checkpoint();
    if (hasHit(track, drum, stepIndex)) removeHit(track, drum, stepIndex);
    else {
      addHit(track, drum, stepIndex);
      if (writing && anchorOk && ctx) setPunch(track, drum, stepIndex, currentCycle(ctx.currentTime));
      ensureAudio();
      var n = nodes[track.id];
      if (n && ctx) n.kit.hit(drum, ctx.currentTime, 104);
    }
    paintDetail();
    paintArrange();
    saveSoon();
  }

  function dialogOpen() {
    return $('help').open || $('save-dialog').open || $('confirm-dialog').open;
  }
  function typingTarget(e) {
    var el = e.target;
    if (!el || !el.closest) return false;
    return !!el.closest('input, textarea, select');
  }

  function paintHistory() {
    $('undo').disabled = undoStack.length === 0;
    $('redo').disabled = redoStack.length === 0;
  }
  function paintTransport() {
    var rec = $('record');
    var hot = phase === 'record' || phase === 'countin';
    rec.setAttribute('aria-pressed', hot ? 'true' : 'false');
    rec.textContent = phase === 'countin' ? 'Get ready' : phase === 'record' ? 'Recording' : 'Record';
    $('loop').setAttribute('aria-pressed', project.loop ? 'true' : 'false');
    $('loop').textContent = project.loop ? 'Loop: On' : 'Loop: Off';
    $('loop').classList.toggle('on', project.loop);
    $('metro').setAttribute('aria-pressed', project.metro ? 'true' : 'false');
    $('metro').textContent = project.metro ? 'Beat click: On' : 'Beat click: Off';
    $('metro').classList.toggle('on', project.metro);
    $('bars-4').setAttribute('aria-checked', project.bars === 4 ? 'true' : 'false');
    $('bars-8').setAttribute('aria-checked', project.bars === 8 ? 'true' : 'false');
    [16, 8, 0].forEach(function (n) {
      $('snap-' + n).setAttribute('aria-checked', project.snap === n ? 'true' : 'false');
    });
    if (document.activeElement !== $('tempo')) {
      $('tempo').value = String(project.bpm);
      $('tempo').setAttribute('aria-valuenow', String(project.bpm));
    }
    $('tempo-val').textContent = String(project.bpm);
    $('add-track').hidden = project.tracks.length >= 8;
    var barOn = !!project.barLoop;
    var barNo = loopBarIndex() + 1;
    $('bar-loop').setAttribute('aria-pressed', barOn ? 'true' : 'false');
    $('bar-loop').classList.toggle('on', barOn);
    $('bar-loop').textContent = barOn ? 'Loop 1 bar: On' : 'Loop 1 bar: Off';
    $('bar-picker').classList.toggle('on', barOn);
    $('bar-pick').textContent = 'Bar ' + barNo;
    $('bar-prev').disabled = barNo <= 1;
    $('bar-next').disabled = barNo >= project.bars;
    paintHistory();
    paintPosition();
  }
  function paintPosition() {
    if (performance.now() < toastUntil) {
      $('position').textContent = toastText;
      return;
    }
    var el = $('position');
    var barNo = loopBarIndex() + 1;
    if (phase === 'idle' || !ctx) {
      el.textContent = project.barLoop ? ('Stopped · Loop bar ' + barNo) : 'Stopped';
      return;
    }
    if (phase === 'countin') {
      el.textContent = project.barLoop
        ? ('Count 1, 2, 3, 4 — then play bar ' + barNo)
        : 'Count 1, 2, 3, 4 — then play';
      return;
    }
    if (phase === 'ending') { el.textContent = 'The song is done'; return; }
    var frac = playheadFraction();
    var word = (phase === 'record' || writing) ? 'Recording' : 'Playing';
    if (frac < 0) { el.textContent = word; return; }
    var total = totalSteps();
    var idx = Math.min(total - 1, Math.max(0, Math.floor(frac * total)));
    var beat = Math.floor((idx % 16) / 4) + 1;
    if (project.barLoop) el.textContent = word + ' · Looping bar ' + (Math.floor(idx / 16) + 1) + ' · Beat ' + beat;
    else el.textContent = word + ' · Bar ' + (Math.floor(idx / 16) + 1) + ' of ' + project.bars + ' · Beat ' + beat;
  }
  function paintTracks() {
    var active = document.activeElement;
    if (active && active.closest && active.closest('#tracks') && (active.classList.contains('track-name') || active.classList.contains('vol') || active.classList.contains('inst'))) return;
    var html = '';
    project.tracks.forEach(function (t) {
      var opts = '<option value="Drums"' + (t.type === 'drums' ? ' selected' : '') + '>Drums</option>';
      BeatEngine.PRESETS.forEach(function (p) {
        opts += '<option value="' + escapeHtml(p.name) + '"' + (t.type === 'inst' && t.preset === p.name ? ' selected' : '') + '>' + escapeHtml(p.name) + '</option>';
      });
      var delLabel = armId === 'del-' + t.id ? 'Sure?' : 'Delete';
      html += '<div class="track' + (t.id === project.selected ? ' selected' : '') + (t.mute ? ' muted' : '') + '" data-id="' + t.id + '" style="--c:' + t.color + '">';
      html += '<div class="track-line"><span class="swatch" aria-hidden="true"></span>';
      html += '<input class="track-name" aria-label="Track name" maxlength="24" value="' + escapeHtml(t.name) + '">';
      html += '<select class="inst" aria-label="Instrument for ' + escapeHtml(t.name) + '">' + opts + '</select></div>';
      html += '<div class="track-controls">';
      html += '<input class="vol" type="range" min="0" max="100" value="' + Math.round(t.volume * 100) + '" aria-label="Volume for ' + escapeHtml(t.name) + '">';
      html += '<button type="button" class="mini mute' + (t.mute ? ' on' : '') + '" aria-pressed="' + (t.mute ? 'true' : 'false') + '">Mute</button>';
      html += '<button type="button" class="mini solo' + (t.solo ? ' on' : '') + '" aria-pressed="' + (t.solo ? 'true' : 'false') + '">Solo</button>';
      html += '<button type="button" class="mini clear">Clear</button>';
      html += '<button type="button" class="mini del warn"' + (project.tracks.length <= 1 ? ' disabled' : '') + '>' + delLabel + '</button>';
      html += '</div></div>';
    });
    $('tracks').innerHTML = html;
  }
  function paintRuler() {
    var box = $('ruler-bars');
    if (!box) return;
    var html = '';
    var active = loopBarIndex();
    var b;
    for (b = 0; b < project.bars; b++) {
      var on = project.barLoop && b === active;
      html += '<button type="button" class="bar-num' + (on ? ' on' : '') + '" data-bar="' + b + '" aria-pressed="' + (on ? 'true' : 'false') + '" aria-label="Loop bar ' + (b + 1) + '">' + (b + 1) + '</button>';
    }
    box.innerHTML = html;
  }
  function paintArrange() {
    paintRuler();
    var html = '';
    var total = totalSteps();
    var mark = '';
    if (project.barLoop && total > 0) {
      var left = (loopBarIndex() * 16) / total * 100;
      var width = 16 / total * 100;
      mark = '<i class="loop-mark" style="left:' + left + '%;width:' + width + '%"></i>';
    }
    project.tracks.forEach(function (t) {
      html += '<div class="lane' + (t.id === project.selected ? ' selected' : '') + '" data-id="' + t.id + '" style="--c:' + t.color + '">';
      html += '<button type="button" class="lane-name">' + escapeHtml(t.name) + '</button><div class="lane-time">';
      html += mark;
      if (t.type === 'drums') {
        BeatEngine.DRUMS.forEach(function (d) {
          (t.pattern[d.id] || []).forEach(function (s) {
            if (s >= total) return;
            html += '<i class="tick ' + d.id + '" style="left:' + (s / total * 100) + '%"></i>';
          });
        });
      } else {
        (t.notes || []).forEach(function (n) {
          if (n.start >= total) return;
          var w = Math.max(0.4, n.dur / total * 100);
          html += '<i class="blob" style="left:' + (n.start / total * 100) + '%;width:' + w + '%"></i>';
        });
      }
      html += '<i class="ph" hidden></i></div></div>';
    });
    $('arrange').innerHTML = html;
    $('arrange').querySelectorAll('.lane-time').forEach(function (el) {
      el.style.backgroundSize = (100 / project.bars) + '% 100%';
    });
  }
  function paintDetail() {
    var box = $('detail');
    var top = box.scrollTop;
    var left = box.scrollLeft;
    var track = selectedTrack();
    box.innerHTML = track.type === 'drums' ? drumHtml(track) : rollHtml(track);
    if (track.type === 'inst') {
      var blocks = box.querySelectorAll('.note-block');
      var grid = box.querySelector('.roll-grid');
      if (blocks.length && grid) {
        var minTop = blocks[0].offsetTop;
        var maxTop = minTop;
        blocks.forEach(function (block) {
          minTop = Math.min(minTop, block.offsetTop);
          maxTop = Math.max(maxTop, block.offsetTop);
        });
        box.scrollTop = Math.max(0, grid.offsetTop + (minTop + maxTop) / 2 - box.clientHeight * 0.35);
      }
    } else {
      box.scrollTop = top;
      box.scrollLeft = left;
    }
    lastStep = -1;
  }
  function drumHtml(track) {
    var html = '<h2 class="editor-title">' + escapeHtml(track.name) + ' · drum boxes</h2>';
    html += '<p class="editor-help">Click a box to turn that sound on or off. Sixteen boxes are one bar. 1, 2, 3, and 4 are the big counts.</p><div class="bars">';
    var b, s, d, stepIndex, on, cls;
    for (b = 0; b < project.bars; b++) {
      var looping = project.barLoop && b === loopBarIndex();
      html += '<div class="bar' + (looping ? ' looping' : '') + '" data-bar="' + b + '">';
      html += '<button type="button" class="bar-label' + (looping ? ' looping' : '') + '" data-loop-bar="' + b + '" aria-pressed="' + (looping ? 'true' : 'false') + '" aria-label="Loop bar ' + (b + 1) + '">Bar ' + (b + 1) + '</button>';
      html += '<div class="bar-grid"><div></div>';
      for (s = 0; s < 16; s++) html += '<div class="beat-no">' + (s % 4 === 0 ? String(s / 4 + 1) : '') + '</div>';
      for (d = 0; d < BeatEngine.DRUMS.length; d++) {
        html += '<div class="row-label">' + BeatEngine.DRUMS[d].label + '</div>';
        for (s = 0; s < 16; s++) {
          stepIndex = b * 16 + s;
          on = hasHit(track, BeatEngine.DRUMS[d].id, stepIndex);
          cls = 'cell';
          if (s % 4 === 0) cls += s === 0 ? ' down' : ' beat';
          if (on) cls += ' on';
          html += '<button type="button" class="' + cls + '" data-drum="' + BeatEngine.DRUMS[d].id + '" data-step="' + stepIndex + '" style="--c:' + track.color + '" aria-pressed="' + (on ? 'true' : 'false') + '" aria-label="' + BeatEngine.DRUMS[d].label + ', bar ' + (b + 1) + ', step ' + (s + 1) + (on ? ', on' : ', off') + '"></button>';
        }
      }
      html += '</div></div>';
    }
    html += '</div>';
    return html;
  }
  function rollHtml(track) {
    var total = totalSteps();
    var notes = (track.notes || []).filter(function (n) { return n.start < total; });
    var html = '<h2 class="editor-title">' + escapeHtml(track.name) + ' · ' + escapeHtml(track.preset) + '</h2>';
    html += '<p class="editor-help">Higher notes sit higher up. Click a note to erase it. Record adds more. It does not erase the old ones.</p>';
    if (!notes.length) {
      html += '<p class="empty-note">Press Record, wait for 1 2 3 4, then play this instrument. Your notes will show up here.</p>';
      return html;
    }
    var lo = 60;
    var hi = 72;
    notes.forEach(function (n) {
      lo = Math.min(lo, n.pitch);
      hi = Math.max(hi, n.pitch);
    });
    if (hi - lo < 8) {
      var mid = Math.round((lo + hi) / 2);
      lo = mid - 4;
      hi = mid + 4;
    }
    lo = clamp(lo, 36, 84);
    hi = clamp(Math.max(hi, lo + 7), lo + 7, 108);
    var rows = hi - lo + 1;
    html += '<div class="roll"><div class="roll-names">';
    var p;
    for (p = hi; p >= lo; p--) {
      html += '<div class="pname' + (WHITE[((p % 12) + 12) % 12] ? '' : ' black') + '">' + noteName(p) + '</div>';
    }
    html += '</div><div class="roll-grid" style="height:' + (rows * 22) + 'px;min-width:' + Math.max(520, total * 16) + 'px">';
    notes.forEach(function (n) {
      var top = (hi - n.pitch) * 22 + 2;
      var left = n.start / total * 100;
      var width = Math.max(1.2, n.dur / total * 100);
      html += '<button type="button" class="note-block" data-id="' + n.id + '" style="--c:' + track.color + ';top:' + top + 'px;left:' + left + '%;width:' + width + '%" aria-label="Erase ' + noteName(n.pitch) + '">' + noteName(n.pitch) + '</button>';
    });
    html += '<i class="ph" hidden></i></div></div>';
    return html;
  }
  function paintPlayer() {
    var track = selectedTrack();
    var sig = track.id + ':' + track.type + ':' + track.color + ':' + keyBase;
    $('player-title').textContent = track.type === 'drums'
      ? track.name + ' · tap a drum'
      : track.name + ' · ' + track.preset;
    $('player-hint').textContent = track.type === 'drums'
      ? 'A S D F G H J K play the drums. White keys do too: C kick, D snare, E hi-hat, F open hat, G clap, A tom, B rim.'
      : 'The A row plays notes. W E T Y U O are the black keys. Z and X change octave. Space holds the notes.';
    $('octave-box').hidden = track.type === 'drums';
    $('pads').hidden = track.type !== 'drums';
    $('keys').hidden = track.type === 'drums';
    $('oct-label').textContent = 'Octave ' + noteName(keyBase).replace(/[0-9-]/g, '') + (Math.floor(keyBase / 12) - 1);
    if (playerSig === sig) { paintKeys(); return; }
    playerSig = sig;
    if (track.type === 'drums') buildPads(track);
    else buildKeys();
  }
  function buildPads(track) {
    var letters = ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K'];
    var html = '';
    BeatEngine.DRUMS.forEach(function (d, i) {
      html += '<button type="button" class="pad" data-drum="' + d.id + '" style="--c:' + track.color + '"><span>' + d.label + '</span><span class="keycap">' + letters[i] + '</span></button>';
    });
    $('pads').innerHTML = html;
  }
  function buildKeys() {
    var box = $('keys');
    box.innerHTML = '';
    var whites = document.createElement('div');
    whites.className = 'whites';
    box.appendChild(whites);
    var note, pc, btn, before, i, p2;
    var whiteCount = 0;
    for (note = 0; note < 18; note++) if (WHITE[(keyBase + note) % 12]) whiteCount++;
    for (note = 0; note < 18; note++) {
      pc = (keyBase + note) % 12;
      if (!WHITE[pc]) continue;
      btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'key white';
      btn.dataset.note = String(keyBase + note);
      btn.textContent = noteName(keyBase + note);
      whites.appendChild(btn);
    }
    for (note = 0; note < 18; note++) {
      pc = (keyBase + note) % 12;
      if (WHITE[pc]) continue;
      before = 0;
      for (i = 0; i < note; i++) {
        p2 = (keyBase + i) % 12;
        if (WHITE[p2]) before++;
      }
      btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'key black';
      btn.dataset.note = String(keyBase + note);
      btn.style.left = ((before - 0.32) / whiteCount * 100) + '%';
      btn.style.width = (0.62 / whiteCount * 100) + '%';
      btn.setAttribute('aria-label', noteName(keyBase + note));
      box.appendChild(btn);
    }
    box.querySelectorAll('.key').forEach(function (key) {
      var midi = Number(key.dataset.note);
      key.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        try { key.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        noteDown(midi, e.shiftKey ? 70 : 106);
      });
      key.addEventListener('pointerup', function () { noteUp(midi); });
      key.addEventListener('pointercancel', function () { noteUp(midi); });
    });
    paintKeys();
  }
  function paintKeys() {
    document.querySelectorAll('#keys .key').forEach(function (key) {
      key.classList.toggle('on', held.has(Number(key.dataset.note)));
    });
  }
  function trashIcon() {
    return '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M8 3h8v2h5v2H3V5h5V3zm1 6h2v10H9V9zm4 0h2v10h-2V9zM6 7h12l-1 14H7L6 7z"/></svg>';
  }
  function paintSlots() {
    var data = readSlots();
    var html = '';
    var i, slot, label, armed;
    for (i = 0; i < 4; i++) {
      slot = data.slots[i];
      label = slot && slot.name ? slot.name : 'Empty';
      armed = slotArm === 'slot-' + i;
      html += '<div class="slot"><b>' + (i + 1) + '</b><span>' + escapeHtml(label) + '</span>';
      html += '<button type="button" class="big ghost" data-save="' + i + '">' + (armed ? 'Replace?' : 'Save') + '</button>';
      html += '<button type="button" class="big play" data-load="' + i + '"' + (slot ? '' : ' disabled') + '>Open</button>';
      html += '<button type="button" class="big trash" data-delete="' + i + '"' + (slot ? '' : ' disabled') + ' aria-label="Delete slot ' + (i + 1) + '">' + trashIcon() + ' Delete</button></div>';
    }
    $('slots').innerHTML = html;
  }
  function paint() {
    if (document.activeElement !== $('song-name')) $('song-name').value = project.name;
    paintTransport();
    paintTracks();
    paintArrange();
    paintDetail();
    paintPlayer();
  }

  function paintPlayhead() {
    var frac = playheadFraction();
    document.querySelectorAll('.ph').forEach(function (el) {
      if (frac < 0) { el.hidden = true; return; }
      el.hidden = false;
      el.style.left = (Math.max(0, Math.min(1, frac)) * 100) + '%';
    });
    var idx = frac < 0 ? -1 : Math.min(totalSteps() - 1, Math.floor(frac * totalSteps()));
    if (idx !== lastStep) {
      document.querySelectorAll('#detail .now').forEach(function (el) { el.classList.remove('now'); });
      document.querySelectorAll('#detail .bar-now').forEach(function (el) { el.classList.remove('bar-now'); });
      if (idx >= 0) {
        document.querySelectorAll('#detail [data-step="' + idx + '"]').forEach(function (el) { el.classList.add('now'); });
        var bar = document.querySelector('#detail .bar[data-bar="' + Math.floor(idx / 16) + '"]');
        if (bar) bar.classList.add('bar-now');
        document.querySelectorAll('#pads .pad').forEach(function (pad) {
          var track = selectedTrack();
          pad.classList.toggle('playing', !!(track && track.type === 'drums' && hasHit(track, pad.dataset.drum, idx)));
        });
      }
      lastStep = idx;
    }
  }
  function paintCount() {
    var el = $('count');
    if (phase === 'countin' && ctx) {
      el.hidden = false;
      var label = '';
      var now = ctx.currentTime;
      clicks.forEach(function (c) { if (c.time <= now + 0.03) label = String(c.label); });
      el.textContent = label || 'Ready';
      return;
    }
    if (writing && anchorOk && ctx) {
      var m = musicalAt(ctx.currentTime);
      if (m != null && m >= 0 && m < 2) {
        el.hidden = false;
        el.textContent = 'Play!';
        return;
      }
    }
    el.hidden = true;
  }
  function frame() {
    requestAnimationFrame(frame);
    if (phase === 'ending' && ctx && ctx.currentTime >= finishAt) {
      var endTime = finishAt;
      if (writing) Array.from(held.keys()).forEach(function (p) { releaseOne(p, endTime); });
      writing = false;
      phase = 'idle';
      anchorOk = false;
      clearBorn();
      paint();
      toast('The song is done.');
      return;
    }
    if (phase === 'idle') return;
    paintCount();
    paintPlayhead();
    paintPosition();
    var recHot = phase === 'record' || phase === 'countin';
    if ($('record').getAttribute('aria-pressed') !== (recHot ? 'true' : 'false')) paintTransport();
  }

  function selectTrack(id) {
    project.selected = id;
    playerSig = '';
    paint();
    saveSoon();
  }
  function clearTrack(track) {
    checkpoint();
    track.pattern = emptyPattern();
    track.notes = [];
    track.punch = {};
    if (nodes[track.id]) {
      nodes[track.id].inst.panic();
      nodes[track.id].kit.panic();
    }
    paint();
    saveSoon();
    toast('Cleared ' + track.name + '. Undo brings it back.');
  }
  function deleteTrack(track) {
    if (project.tracks.length <= 1) return;
    if (!confirmArm('del-' + track.id)) {
      paintTracks();
      toast('Press Delete again to remove ' + track.name + '.');
      return;
    }
    checkpoint();
    project.tracks = project.tracks.filter(function (t) { return t.id !== track.id; });
    if (nodes[track.id]) {
      nodes[track.id].inst.panic();
      nodes[track.id].kit.panic();
      delete nodes[track.id];
    }
    if (project.selected === track.id) project.selected = project.tracks[0].id;
    playerSig = '';
    paint();
    saveSoon();
  }
  function addTrack() {
    if (project.tracks.length >= 8) return;
    checkpoint();
    var id = project.nextId++;
    var used = {};
    var color = COLORS[project.tracks.length % COLORS.length];
    var ci;
    project.tracks.forEach(function (t) { used[t.color] = true; });
    for (ci = 0; ci < COLORS.length; ci++) {
      if (!used[COLORS[ci]]) { color = COLORS[ci]; break; }
    }
    project.tracks.push(makeTrack(id, 'Track ' + (project.tracks.length + 1), 'inst', 'Organ', color, 0.8));
    project.selected = id;
    if (mix) nodesFor(project.tracks[project.tracks.length - 1]);
    playerSig = '';
    paint();
    saveSoon();
  }
  function setInstrument(track, value) {
    checkpoint();
    if (value === 'Drums') {
      track.type = 'drums';
      track.preset = 'Drums';
    } else {
      track.type = 'inst';
      track.preset = value;
      if (nodes[track.id]) nodes[track.id].inst.setPreset(value);
    }
    if (nodes[track.id]) {
      nodes[track.id].inst.panic();
      nodes[track.id].kit.panic();
    }
    applyAllGains();
    playerSig = '';
    paint();
    saveSoon();
  }

  function paintLoopChrome() {
    paintTransport();
    paintArrange();
    paintDetail();
  }
  function retargetStep() {
    if (phase !== 'play' && phase !== 'record' && phase !== 'countin') return;
    var start = regionStart();
    var end = start + regionLength();
    if (step < start || step >= end) {
      step = start;
      if (phase !== 'countin') cycle++;
    }
  }
  function setBarLoop(on) {
    var next = !!on;
    if (project.barLoop === next) {
      paintLoopChrome();
      return;
    }
    project.barLoop = next;
    project.loopBar = loopBarIndex();
    if (phase === 'play' || phase === 'record') {
      cycle = 0;
      clearBorn();
      held.forEach(function (h) { h.cycle = 0; });
      var start = regionStart();
      var end = start + regionLength();
      if (next && (step < start || step >= end)) step = start;
    }
    paintLoopChrome();
    saveSoon();
  }
  function chooseLoopBar(index, turnOn) {
    var bars = project.bars === 8 ? 8 : 4;
    var n = Math.round(Number(index));
    if (!(n >= 0)) n = 0;
    if (n >= bars) n = bars - 1;
    var wasOn = !!project.barLoop;
    project.loopBar = n;
    if (turnOn) project.barLoop = true;
    if (!wasOn && project.barLoop && (phase === 'play' || phase === 'record')) {
      cycle = 0;
      clearBorn();
      held.forEach(function (h) { h.cycle = 0; });
      var start = regionStart();
      var end = start + regionLength();
      if (step < start || step >= end) step = start;
    } else retargetStep();
    paintLoopChrome();
    saveSoon();
  }
  function nudgeLoopBar(dir) {
    chooseLoopBar(loopBarIndex() + dir, false);
  }
  var confirmAction = null;
  function askConfirm(lead, onYes) {
    $('confirm-title').textContent = 'Are you sure?';
    $('confirm-lead').textContent = lead;
    $('confirm-yes').textContent = 'Yes, delete';
    confirmAction = onYes;
    $('confirm-dialog').showModal();
    $('confirm-no').focus();
  }
  function eraseSlot(index) {
    var data = readSlots();
    if (!data.slots[index]) return;
    data.slots[index] = null;
    writeSlots(data);
    if (slotArm === 'slot-' + index) slotArm = '';
    paintSlots();
    $('save-status').textContent = 'Slot ' + (index + 1) + ' is empty.';
  }
  function eraseAllSlots() {
    writeSlots({ slots: [null, null, null, null] });
    slotArm = '';
    paintSlots();
    $('save-status').textContent = 'All save slots are empty.';
  }
  function deleteSlot(index) {
    var data = readSlots();
    var slot = data.slots[index];
    if (!slot) return;
    var name = slot.name || 'this song';
    askConfirm('Delete “' + name + '” from slot ' + (index + 1) + '?', function () {
      eraseSlot(index);
    });
  }
  function clearAllSaves() {
    var data = readSlots();
    var any = data.slots.some(function (slot) { return !!slot; });
    if (!any) {
      $('save-status').textContent = 'All save slots are already empty.';
      return;
    }
    askConfirm('Delete all 4 saved songs on this computer? The song you are playing stays.', function () {
      eraseAllSlots();
    });
  }

  function openSave() {
    slotArm = '';
    paintSlots();
    $('new-song').textContent = 'New song';
    $('save-status').textContent = 'Saved in this browser on this computer.';
    $('save-dialog').showModal();
  }
  function saveSlot(index) {
    var data = readSlots();
    if (data.slots[index] && slotArm !== 'slot-' + index) {
      slotArm = 'slot-' + index;
      paintSlots();
      $('save-status').textContent = 'Slot ' + (index + 1) + ' already has a song. Press Save again to replace it.';
      return;
    }
    slotArm = '';
    var snap = capture();
    data.slots[index] = { name: snap.name, project: snap, savedAt: Date.now() };
    writeSlots(data);
    paintSlots();
    $('save-status').textContent = 'Saved “' + snap.name + '” in slot ' + (index + 1) + '.';
    saveCurrent();
  }
  function loadSlot(index) {
    var data = readSlots();
    var slot = data.slots[index];
    if (!slot || !slot.project) return;
    checkpoint();
    onStop();
    applyState(slot.project);
    $('song-name').value = project.name;
    $('save-status').textContent = 'Opened “' + project.name + '”.';
    toast('Opened ' + project.name + '.');
  }
  function newSong() {
    if (hasMusic() && !confirmArm('new')) {
      $('new-song').textContent = 'Erase this song?';
      $('save-status').textContent = 'Press New song again to start over. Slots you already saved stay put.';
      return;
    }
    $('new-song').textContent = 'New song';
    checkpoint();
    onStop();
    project = freshProject();
    syncNodes();
    playerSig = '';
    $('song-name').value = project.name;
    paint();
    saveCurrent();
    $('save-status').textContent = 'Started a new song.';
  }
  function renderMix(data) {
    var song = data.bars * 4 * (60 / data.bpm);
    var tail = 3.5;
    var rate = 44100;
    var offline = new OfflineAudioContext(2, Math.ceil((song + tail) * rate), rate);
    var offlineMix = BeatEngine.createMix(offline, offline.destination);
    var t0 = 0.05;
    var stepDur = (60 / data.bpm) / 4;
    var total = data.bars * 16;
    data.tracks.forEach(function (track) {
      if (!isAudible(track, data.tracks)) return;
      if (track.type === 'drums') {
        var kit = offlineMix.createDrums();
        kit.output.gain.value = track.volume;
        BeatEngine.DRUMS.forEach(function (d) {
          (track.pattern[d.id] || []).forEach(function (s) {
            if (s >= 0 && s < total) kit.hit(d.id, t0 + s * stepDur, 108);
          });
        });
        return;
      }
      var inst = offlineMix.createInstrument();
      inst.setPreset(track.preset);
      inst.output.gain.value = track.volume;
      var events = [];
      (track.notes || []).forEach(function (n) {
        if (n.start >= total) return;
        events.push({ t: n.start, on: true, n: n });
        events.push({ t: Math.min(total, n.start + n.dur), on: false, n: n });
      });
      events.sort(function (a, b) {
        if (a.t !== b.t) return a.t - b.t;
        return a.on === b.on ? 0 : a.on ? 1 : -1;
      });
      events.forEach(function (ev) {
        var when = t0 + ev.t * stepDur;
        if (ev.on) inst.noteOn(ev.n.pitch, ev.n.vel || 100, when, 'seq', ev.n.id);
        else inst.noteOff(ev.n.pitch, when, 'seq', ev.n.id);
      });
    });
    return offline.startRendering();
  }
  function downloadWav() {
    var button = $('export');
    button.disabled = true;
    button.textContent = 'Making the file…';
    $('save-status').textContent = 'Mixing the song…';
    var data = capture();
    renderMix(data).then(function (buffer) {
      var blob = BeatEngine.encodeWav(buffer);
      var a = document.createElement('a');
      var slug = (data.name || 'song').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'song';
      a.href = URL.createObjectURL(blob);
      a.download = 'beat-studio-' + slug + '.wav';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      $('save-status').textContent = 'Downloaded ' + a.download + '.';
    }).catch(function () {
      $('save-status').textContent = 'The music file could not be made. Try again.';
    }).then(function () {
      button.disabled = false;
      button.textContent = 'Download WAV';
    });
  }

  function setMidiStatus(kind, text) {
    var pill = $('midi-pill');
    pill.classList.remove('on', 'wait', 'bad');
    pill.classList.add(kind);
    $('midi-label').textContent = text;
  }
  function isDawPort(port) {
    return /daw|mcu|hui|mackie|midiin\s*2|midiin2|port\s*2/i.test((port && port.name) || '');
  }
  function bindInputs() {
    if (!midiAccess) return;
    var inputs = Array.from(midiAccess.inputs.values());
    inputs.forEach(function (input) {
      input.onmidimessage = function (e) { onMidi(e, input); };
    });
    if (!inputs.length) {
      setMidiStatus('wait', 'Plug in a keyboard');
      return;
    }
    var named = inputs.filter(function (p) { return /keylab|arturia|minilab/i.test(p.name || ''); });
    var main = (named.length ? named : inputs).filter(function (p) { return !isDawPort(p); })[0] || inputs[0];
    var label = (main.name || 'MIDI keyboard').replace(/\s+/g, ' ').trim();
    if (/minilab\s*3/i.test(label)) label = 'MiniLab 3';
    else if (/keylab/i.test(label) && /61/.test(label)) label = 'KeyLab Essential 61';
    else if (/keylab/i.test(label)) label = 'KeyLab Essential 49';
    setMidiStatus('on', 'Keyboard: ' + label);
  }
  function onMidi(e, port) {
    var d = e.data;
    if (!d || d.length < 2 || dialogOpen()) return;
    var status = d[0] & 0xf0;
    var ch = d[0] & 0x0f;
    if (status === 0xb0) {
      if (d[1] === 64) setPedal(d[2] >= 64);
      if (d[1] === 1) {
        var track = selectedTrack();
        if (track && track.type === 'inst' && nodes[track.id]) nodes[track.id].inst.setMod(d[2]);
      }
      if (d[1] === 120 || d[1] === 123) {
        held.clear();
        if (mix) mix.panic();
        paintKeys();
      }
      return;
    }
    if (status === 0xe0 && d.length >= 3) {
      var bend = (((d[2] << 7) | d[1]) - 8192) / 8192;
      var current = selectedTrack();
      if (current && current.type === 'inst' && nodes[current.id]) nodes[current.id].inst.setBend(bend);
      return;
    }
    if (status !== 0x90 && status !== 0x80) return;
    var note = d[1];
    var vel = status === 0x80 || d.length < 3 ? 0 : d[2];
    if (isDawPort(port) && vel) {
      if (note === 94) onPlay();
      else if (note === 93) onStop();
      else if (note === 95) onRecord();
      else if (note === 86) $('loop').click();
      return;
    }
    if (isDawPort(port)) return;
    if (!vel) { noteUp(note); return; }
    if (ch === 9 && note >= 36 && note <= 43) {
      var drumTrack = selectedTrack();
      var writePads = drumTrack && drumTrack.type === 'drums';
      if (!writePads) drumTrack = firstDrumTrack();
      if (drumTrack) playDrum(BeatEngine.DRUMS[note - 36].id, vel, drumTrack, writePads);
      return;
    }
    noteDown(note, vel);
  }
  function requestMidi() {
    if (!navigator.requestMIDIAccess) {
      setMidiStatus('bad', 'Use Chrome for USB keyboards');
      return;
    }
    navigator.requestMIDIAccess({ sysex: false }).then(function (access) {
      midiAccess = access;
      access.onstatechange = function () { bindInputs(); };
      bindInputs();
    }).catch(function (err) {
      if (err && err.name === 'NotAllowedError') setMidiStatus('wait', 'Click to allow the keyboard');
      else setMidiStatus('wait', 'Plug in a keyboard');
    });
  }

  function shiftOctave(dir) {
    if (ctx) Array.from(held.keys()).forEach(function (p) { releaseOne(p, ctx.currentTime); });
    else held.clear();
    keyBase = clamp(keyBase + dir * 12, 36, 84);
    playerSig = '';
    paintPlayer();
  }

  function bind() {
    $('play').addEventListener('click', onPlay);
    $('stop').addEventListener('click', onStop);
    $('record').addEventListener('click', onRecord);
    $('loop').addEventListener('click', function () {
      project.loop = !project.loop;
      paintTransport();
      saveSoon();
    });
    $('bar-loop').addEventListener('click', function () { setBarLoop(!project.barLoop); });
    $('bar-prev').addEventListener('click', function () { nudgeLoopBar(-1); });
    $('bar-next').addEventListener('click', function () { nudgeLoopBar(1); });
    $('metro').addEventListener('click', function () {
      project.metro = !project.metro;
      paintTransport();
      saveSoon();
    });
    $('tempo').addEventListener('input', function () {
      project.bpm = clamp(Number(this.value), 60, 160);
      $('tempo-val').textContent = String(project.bpm);
      this.setAttribute('aria-valuenow', String(project.bpm));
      saveSoon();
    });
    $('bars-4').addEventListener('click', function () { setBars(4); });
    $('bars-8').addEventListener('click', function () { setBars(8); });
    $('snap-16').addEventListener('click', function () { setSnap(16); });
    $('snap-8').addEventListener('click', function () { setSnap(8); });
    $('snap-0').addEventListener('click', function () { setSnap(0); });
    $('undo').addEventListener('click', undoAct);
    $('redo').addEventListener('click', redoAct);
    $('save-open').addEventListener('click', openSave);
    $('add-track').addEventListener('click', addTrack);
    $('song-name').addEventListener('input', function () {
      project.name = this.value.slice(0, 40);
      saveSoon();
    });
    $('tracks').addEventListener('click', function (e) {
      var row = e.target.closest('.track');
      if (!row) return;
      var track = trackById(Number(row.dataset.id));
      if (!track) return;
      if (track.id !== project.selected && !e.target.closest('input, select')) selectTrack(track.id);
      if (e.target.closest('.mute')) {
        track.mute = !track.mute;
        applyAllGains();
        paintTracks();
        saveSoon();
      } else if (e.target.closest('.solo')) {
        track.solo = !track.solo;
        applyAllGains();
        paintTracks();
        saveSoon();
      } else if (e.target.closest('.clear')) clearTrack(track);
      else if (e.target.closest('.del')) deleteTrack(track);
    });
    $('tracks').addEventListener('input', function (e) {
      var row = e.target.closest('.track');
      if (!row) return;
      var track = trackById(Number(row.dataset.id));
      if (!track) return;
      if (e.target.classList.contains('track-name')) {
        track.name = e.target.value.slice(0, 24);
        paintArrange();
        saveSoon();
      } else if (e.target.classList.contains('vol')) {
        track.volume = Number(e.target.value) / 100;
        applyGain(track);
        saveSoon();
      }
    });
    $('tracks').addEventListener('change', function (e) {
      if (!e.target.classList.contains('inst')) return;
      var row = e.target.closest('.track');
      var track = trackById(Number(row.dataset.id));
      if (track) setInstrument(track, e.target.value);
    });
    $('arrange').addEventListener('click', function (e) {
      var lane = e.target.closest('.lane');
      if (!lane) return;
      selectTrack(Number(lane.dataset.id));
    });
    $('ruler').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-bar]');
      if (!btn) return;
      chooseLoopBar(Number(btn.dataset.bar), true);
    });
    $('detail').addEventListener('click', function (e) {
      var barBtn = e.target.closest('[data-loop-bar]');
      if (barBtn) {
        chooseLoopBar(Number(barBtn.dataset.loopBar), true);
        return;
      }
      var cell = e.target.closest('.cell');
      if (cell) {
        var drums = selectedTrack();
        if (drums && drums.type === 'drums') onCell(drums, cell.dataset.drum, Number(cell.dataset.step));
        return;
      }
      var block = e.target.closest('.note-block');
      if (!block) return;
      var track = selectedTrack();
      if (!track) return;
      checkpoint();
      var id = Number(block.dataset.id);
      var note = null;
      track.notes = track.notes.filter(function (n) {
        if (n.id === id) { note = n; return false; }
        return true;
      });
      if (note && nodes[track.id] && ctx) nodes[track.id].inst.noteOff(note.pitch, ctx.currentTime, 'seq', note.id);
      paintDetail();
      paintArrange();
      saveSoon();
      toast('Erased that note. Undo brings it back.');
    });
    $('pads').addEventListener('pointerdown', function (e) {
      var pad = e.target.closest('.pad');
      if (!pad) return;
      e.preventDefault();
      playDrum(pad.dataset.drum, 112);
    });
    $('oct-down').addEventListener('click', function () { shiftOctave(-1); });
    $('oct-up').addEventListener('click', function () { shiftOctave(1); });
    $('help-btn').addEventListener('click', function () { $('help').showModal(); });
    $('help-close').addEventListener('click', function () {
      $('help').close();
      try { localStorage.setItem(HELP_KEY, '1'); } catch (err) { /* ignore */ }
    });
    $('help').addEventListener('click', function (e) { if (e.target === $('help')) $('help').close(); });
    $('save-close').addEventListener('click', function () { $('save-dialog').close(); });
    $('save-dialog').addEventListener('click', function (e) { if (e.target === $('save-dialog')) $('save-dialog').close(); });
    $('confirm-yes').addEventListener('click', function () {
      var fn = confirmAction;
      confirmAction = null;
      if ($('confirm-dialog').open) $('confirm-dialog').close();
      if (fn) fn();
    });
    $('confirm-no').addEventListener('click', function () {
      confirmAction = null;
      if ($('confirm-dialog').open) $('confirm-dialog').close();
    });
    $('confirm-dialog').addEventListener('close', function () { confirmAction = null; });
    $('confirm-dialog').addEventListener('click', function (e) {
      if (e.target !== $('confirm-dialog')) return;
      confirmAction = null;
      $('confirm-dialog').close();
    });
    $('clear-all').addEventListener('click', clearAllSaves);
    $('slots').addEventListener('click', function (e) {
      var delBtn = e.target.closest('[data-delete]');
      if (delBtn) {
        if (!delBtn.disabled) deleteSlot(Number(delBtn.dataset.delete));
        return;
      }
      var saveBtn = e.target.closest('[data-save]');
      var loadBtn = e.target.closest('[data-load]');
      if (saveBtn) saveSlot(Number(saveBtn.dataset.save));
      if (loadBtn && !loadBtn.disabled) loadSlot(Number(loadBtn.dataset.load));
    });
    $('new-song').addEventListener('click', newSong);
    $('export').addEventListener('click', downloadWav);
    $('midi-pill').addEventListener('click', requestMidi);
    $('full-btn').addEventListener('click', function () {
      var root = document.documentElement;
      if (!document.fullscreenElement && !document.webkitFullscreenElement) {
        (root.requestFullscreen || root.webkitRequestFullscreen).call(root);
      } else {
        (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      }
    });
    document.addEventListener('pointerdown', function () { ensureAudio(); });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || !$('confirm-dialog').open) return;
      confirmAction = null;
      $('confirm-dialog').close();
      e.preventDefault();
      e.stopPropagation();
    }, true);
    document.addEventListener('keydown', function (e) {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && (e.key === 'z' || e.key === 'Z' || e.key === 'y' || e.key === 'Y')) {
        if (typingTarget(e)) return;
        e.preventDefault();
        if (e.key === 'y' || e.key === 'Y' || e.shiftKey) redoAct();
        else undoAct();
        return;
      }
      if (e.key === 'Escape') {
        if (e.defaultPrevented || $('confirm-dialog').open) return;
        if ($('save-dialog').open) { $('save-dialog').close(); return; }
        if ($('help').open) $('help').close();
        return;
      }
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || dialogOpen() || typingTarget(e)) return;
      var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      var track = selectedTrack();
      if (track && track.type === 'inst' && (k === 'z' || k === 'x')) {
        e.preventDefault();
        shiftOctave(k === 'x' ? 1 : -1);
        return;
      }
      if (track && track.type === 'drums' && DRUM_KEYS[k]) {
        if (keysDown.has(k)) return;
        keysDown.add(k);
        e.preventDefault();
        playDrum(DRUM_KEYS[k], e.shiftKey ? 70 : 112);
        return;
      }
      if (track && track.type === 'inst' && KEYMAP[k] != null) {
        if (keysDown.has(k)) return;
        keysDown.add(k);
        e.preventDefault();
        noteDown(keyBase + KEYMAP[k], e.shiftKey ? 70 : 106);
        return;
      }
      if (e.key === ' ' && !(e.target && e.target.closest && e.target.closest('button, a'))) {
        e.preventDefault();
        ensureAudio();
        setPedal(true);
      }
    });
    document.addEventListener('keyup', function (e) {
      var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (keysDown.has(k)) {
        keysDown.delete(k);
        var track = selectedTrack();
        if (track && track.type === 'inst' && KEYMAP[k] != null) noteUp(keyBase + KEYMAP[k]);
      }
      if (e.key === ' ') setPedal(false);
    });
    window.addEventListener('blur', function () {
      keysDown.clear();
      setPedal(false);
      if (ctx) Array.from(held.keys()).forEach(function (p) { releaseOne(p, ctx.currentTime); });
      else held.clear();
      paintKeys();
    });
  }
  function setBars(n) {
    project.bars = n === 8 ? 8 : 4;
    if (project.loopBar >= project.bars) project.loopBar = project.bars - 1;
    if (phase === 'play' || phase === 'record') {
      var start = regionStart();
      var end = start + regionLength();
      if (step < start || step >= end) {
        step = start;
        cycle = 0;
        clearBorn();
      }
    }
    paintTransport();
    paintArrange();
    paintDetail();
    saveSoon();
  }
  function setSnap(n) {
    project.snap = n;
    paintTransport();
    saveSoon();
    toast(n === 16 ? 'Notes snap to every small box.' : n === 8 ? 'Notes snap to every other box.' : 'Snap is off. Notes land where you play them.');
  }

  function energy(buffer, t0, t1) {
    var rate = buffer.sampleRate;
    var a = Math.max(0, Math.floor(t0 * rate));
    var b = Math.min(buffer.length, Math.floor(t1 * rate));
    var data = buffer.getChannelData(0);
    var sum = 0;
    var n = 0;
    var i;
    for (i = a; i < b; i += 4) { sum += data[i] * data[i]; n++; }
    return n ? Math.sqrt(sum / n) : 0;
  }
  function peakOf(buffer) {
    var max = 0;
    var c, data, i, a;
    for (c = 0; c < buffer.numberOfChannels; c++) {
      data = buffer.getChannelData(c);
      for (i = 0; i < data.length; i += 8) {
        a = Math.abs(data[i]);
        if (a > max) max = a;
      }
    }
    return max;
  }
  function selfTest() {
    var lines = [];
    function check(name, ok, extra) {
      lines.push((ok ? 'PASS ' : 'FAIL ') + name + (extra ? ' (' + extra + ')' : ''));
    }
    check('snap 16 near 0', quantizePos(0.49, 16, 64) === 0);
    check('snap 16 rounds up', quantizePos(0.5, 16, 64) === 1);
    check('snap 16 wraps the end', quantizePos(63.6, 16, 64) === 0);
    check('snap 8 lands on eighths', quantizePos(3.1, 8, 64) === 4);
    check('snap off keeps detail', quantizePos(1.2, 0, 64) === 1.25);
    check('duration at least a box', quantizeDur(0.2, 16, 64, 0) === 1);
    check('duration caps at the end', quantizeDur(8, 16, 64, 62) === 2);
    var tracks = [
      { mute: false, solo: false },
      { mute: true, solo: false },
      { mute: false, solo: true }
    ];
    check('mute is quiet', isAudible(tracks[1], tracks) === false);
    check('solo wins the mix', isAudible(tracks[0], tracks) === false && isAudible(tracks[2], tracks) === true);
    check('solo and mute stays quiet', isAudible({ mute: true, solo: true }, [{ mute: true, solo: true }]) === false);

    var demo = freshProject();
    demo.bpm = 120;
    demo.bars = 4;
    demo.tracks[0].pattern.kick = [0, 8, 16, 24];
    demo.tracks[0].pattern.snare = [4, 12, 20, 28];
    demo.tracks[0].pattern.hat = [2, 6, 10, 14];
    demo.tracks[1].notes = [{ id: 10, pitch: 60, vel: 108, start: 16, dur: 8 }];
    demo.tracks[3].notes = [{ id: 11, pitch: 67, vel: 100, start: 24, dur: 4 }];
    demo.tracks[2].notes = [{ id: 12, pitch: 48, vel: 110, start: 16, dur: 8 }];
    var back = capture();
    return renderMix(demo).then(function (buffer) {
      var kick = energy(buffer, 0.06, 0.2);
      var snare = energy(buffer, 0.56, 0.72);
      var keys = energy(buffer, 2.15, 2.45);
      var melody = energy(buffer, 3.1, 3.35);
      var quiet = energy(buffer, 0, 0.02);
      var peak = peakOf(buffer);
      check('kick has sound', kick > 0.02, kick.toFixed(4));
      check('snare has sound', snare > 0.008, snare.toFixed(4));
      check('keys have sound', keys > 0.004, keys.toFixed(4));
      check('melody has sound', melody > 0.003, melody.toFixed(4));
      check('starts quiet', quiet < 0.003, quiet.toFixed(4));
      check('mix is not clipping', peak > 0.05 && peak < 0.99, peak.toFixed(3));
      demo.tracks[0].mute = true;
      return renderMix(demo).then(function (muted) {
        check('muted drums drop out', energy(muted, 0.06, 0.2) < kick * 0.35, energy(muted, 0.06, 0.2).toFixed(4));
        check('keys play with drums muted', energy(muted, 2.2, 2.6) > 0.004, energy(muted, 2.2, 2.6).toFixed(4));
        var blob = BeatEngine.encodeWav(buffer);
        return blob.arrayBuffer().then(function (ab) {
          var view = new Uint8Array(ab);
          var riff = String.fromCharCode(view[0], view[1], view[2], view[3]);
          var wave = String.fromCharCode(view[8], view[9], view[10], view[11]);
          check('wav header', riff === 'RIFF' && wave === 'WAVE' && ab.byteLength > 1000, riff + ' ' + ab.byteLength);
          return liveClockCheck();
        });
      });
    }).then(function (clockOk) {
      check('playhead follows the audio clock', clockOk.ok, clockOk.detail);
      applyState(back);
      onStop();
      return barLoopChecks(check);
    }).then(function () {
      applyState(back);
      onStop();
      return swCheck();
    }).then(function (swOk) {
      check('service worker precache', swOk.ok, swOk.detail);
      return saveDeleteChecks(check);
    }).then(function () {
      var failed = lines.some(function (line) { return line.indexOf('FAIL') === 0; });
      lines.push(failed ? 'SELFTEST FAIL' : 'SELFTEST PASS');
      var text = lines.join('\n');
      var out = $('selftest');
      out.hidden = false;
      out.textContent = text;
      return text;
    }).catch(function (err) {
      lines.push('FAIL exception ' + (err && err.message ? err.message : err));
      lines.push('SELFTEST FAIL');
      $('selftest').hidden = false;
      $('selftest').textContent = lines.join('\n');
      return lines.join('\n');
    });
  }
  function liveClockCheck() {
    return new Promise(function (resolve) {
      var c = ensureAudio();
      if (!c) { resolve({ ok: false, detail: 'no audio' }); return; }
      var run = function () {
        project.bpm = 120;
        project.loop = true;
        project.bars = 4;
        startTransport('play');
        setTimeout(function () {
          var m = musicalAt(c.currentTime);
          var elapsed = c.currentTime;
          onStop();
          var ok = m != null && m > 0.8 && m < 12 && c.state === 'running';
          resolve({ ok: ok, detail: 'pos ' + (m == null ? 'null' : m.toFixed(2)) + ' t ' + elapsed.toFixed(2) });
        }, 450);
      };
      if (c.state === 'running') run();
      else c.resume().then(run).catch(function () { resolve({ ok: false, detail: 'suspended' }); });
    });
  }
  function barLoopChecks(check) {
    project.bpm = 120;
    project.bars = 4;
    project.loop = true;
    project.barLoop = true;
    project.loopBar = 2;
    project.snap = 16;
    var c = ensureAudio();
    if (!c) {
      check('one bar loop math', false, 'no audio');
      return Promise.resolve();
    }
    anchorOk = true;
    anchorSp = sp();
    anchorTime = c.currentTime;
    anchorStep = 0;
    var atStart = loopPos(c.currentTime);
    anchorStep = 15.25;
    var nearEnd = loopPos(c.currentTime);
    anchorStep = 16;
    var wrapped = loopPos(c.currentTime);
    var cycleAtWrap = currentCycle(c.currentTime);
    check('one bar loop starts on that bar', atStart === 32, String(atStart));
    check('one bar loop stays inside the bar', nearEnd > 47 && nearEnd < 48, String(nearEnd));
    check('one bar loop wraps to the same bar', wrapped === 32, String(wrapped));
    check('one bar loop counts repeats', cycleAtWrap === 1, String(cycleAtWrap));

    var track = project.tracks[1];
    track.notes = [];
    anchorStep = 0;
    anchorTime = c.currentTime - (6.4 * sp());
    commitNote(track, 67, 100, 34.2, c.currentTime, 0);
    var note = track.notes[0];
    check('recorded note lands in the looped bar', !!note && note.start >= 32 && note.start < 48, note ? (note.start + '+' + note.dur) : 'none');
    check('recorded note snaps inside the bar', !!note && note.start === 34 && note.dur === 4, note ? (note.start + '+' + note.dur) : 'none');

    var drums = project.tracks[0];
    drums.pattern = emptyPattern();
    onCell(drums, 'kick', 4);
    onCell(drums, 'snare', 40);
    check('drum grid edits outside the looped bar', hasHit(drums, 'kick', 4));
    check('drum grid edits inside the looped bar', hasHit(drums, 'snare', 40));

    setBarLoop(false);
    check('loop 1 bar off uses the whole song', regionStart() === 0 && regionLength() === totalSteps() && project.barLoop === false, String(regionLength()));

    project.barLoop = true;
    project.loopBar = 1;
    anchorOk = true;
    anchorSp = sp();
    anchorStep = 15.6;
    anchorTime = c.currentTime;
    var edgePos = loopPos(c.currentTime);
    var edgeStep = quantizePos(edgePos - regionStart(), 16, regionLength()) + regionStart();
    check('drum hit at the bar edge stays in that bar', edgeStep === 16, String(edgeStep));

    return barLoopClockCheck().then(function (clock) {
      check('playhead stays in the looped bar', clock.ok, clock.detail);
      return barLoopRecordCheck();
    }).then(function (rec) {
      check('count-in recording lands in the looped bar', rec.ok, rec.detail);
      return barLoopReleaseCheck();
    }).then(function (released) {
      check('turning loop 1 bar off continues the full song', released.ok, released.detail);
    });
  }
  function barLoopClockCheck() {
    return new Promise(function (resolve) {
      var c = ensureAudio();
      if (!c) { resolve({ ok: false, detail: 'no audio' }); return; }
      var run = function () {
        project.bpm = 120;
        project.loop = true;
        project.bars = 8;
        project.barLoop = true;
        project.loopBar = 3;
        onStop();
        startTransport('play');
        setTimeout(function () {
          var pos = loopPos(c.currentTime);
          onStop();
          resolve({ ok: pos != null && pos >= 48 && pos < 64, detail: 'pos ' + (pos == null ? 'null' : pos.toFixed(2)) });
        }, 500);
      };
      if (c.state === 'running') run();
      else c.resume().then(run).catch(function () { resolve({ ok: false, detail: 'suspended' }); });
    });
  }
  function barLoopRecordCheck() {
    return new Promise(function (resolve) {
      var c = ensureAudio();
      if (!c) { resolve({ ok: false, detail: 'no audio' }); return; }
      var run = function () {
        project.bpm = 160;
        project.loop = true;
        project.bars = 4;
        project.barLoop = true;
        project.loopBar = 1;
        project.snap = 16;
        project.selected = project.tracks[1].id;
        var track = project.tracks[1];
        track.type = 'inst';
        track.notes = [];
        onStop();
        startTransport('record');
        setTimeout(function () {
          if (phase !== 'record') {
            onStop();
            resolve({ ok: false, detail: 'phase ' + phase });
            return;
          }
          var pos = loopPos(c.currentTime);
          noteDown(72, 100);
          setTimeout(function () {
            noteUp(72);
            var heard = track.notes[0];
            onStop();
            var ok = !!heard && heard.start >= 16 && heard.start < 32 && heard.start + heard.dur <= 32 && pos != null && pos >= 16 && pos < 32;
            resolve({ ok: ok, detail: 'pos ' + (pos == null ? 'null' : pos.toFixed(2)) + ' note ' + (heard ? heard.start + '+' + heard.dur : 'none') });
          }, 220);
        }, 2000);
      };
      if (c.state === 'running') run();
      else c.resume().then(run).catch(function () { resolve({ ok: false, detail: 'suspended' }); });
    });
  }
  function barLoopReleaseCheck() {
    return new Promise(function (resolve) {
      var c = ensureAudio();
      if (!c) { resolve({ ok: false, detail: 'no audio' }); return; }
      var run = function () {
        project.bpm = 120;
        project.bars = 4;
        project.loop = true;
        project.barLoop = true;
        project.loopBar = 0;
        onStop();
        startTransport('play');
        setTimeout(function () {
          setBarLoop(false);
          setTimeout(function () {
            var pos = loopPos(c.currentTime);
            onStop();
            resolve({ ok: pos != null && pos > 16 && pos < 48, detail: 'pos ' + (pos == null ? 'null' : pos.toFixed(2)) });
          }, 2200);
        }, 300);
      };
      if (c.state === 'running') run();
      else c.resume().then(run).catch(function () { resolve({ ok: false, detail: 'suspended' }); });
    });
  }
  function saveDeleteChecks(check) {
    var pianoKey = 'piano-club-v1';
    var keylabKey = 'keylab-synth-lab-v1';
    var pianoSentinel = '{"keep":true}';
    var keylabSentinel = '{"keep":1}';
    var slotsBefore = null;
    var pianoBefore = null;
    var keylabBefore = null;
    try {
      slotsBefore = localStorage.getItem(SLOTS_KEY);
      pianoBefore = localStorage.getItem(pianoKey);
      keylabBefore = localStorage.getItem(keylabKey);
      localStorage.setItem(pianoKey, pianoSentinel);
      localStorage.setItem(keylabKey, keylabSentinel);
    } catch (err) {
      check('save delete storage', false, 'localStorage blocked');
      return Promise.resolve();
    }
    var currentBefore = localStorage.getItem(CURRENT_KEY);
    var helpBefore = localStorage.getItem(HELP_KEY);
    writeSlots({
      slots: [
        { name: 'Alpha', project: freshProject(), savedAt: 1 },
        { name: 'Beta', project: freshProject(), savedAt: 2 },
        { name: 'Gamma', project: freshProject(), savedAt: 3 },
        null
      ]
    });
    eraseSlot(0);
    var afterOne = readSlots();
    check('delete empties that slot', afterOne.slots[0] == null, afterOne.slots[0] ? 'still full' : 'empty');
    check('delete keeps the other slots', !!(afterOne.slots[1] && afterOne.slots[1].name === 'Beta' && afterOne.slots[2] && afterOne.slots[2].name === 'Gamma'), 'slots');
    eraseAllSlots();
    var cleared = readSlots();
    check('clear all saves empties every slot', cleared.slots.every(function (slot) { return slot == null; }));
    check('delete does not touch other pages', localStorage.getItem(pianoKey) === pianoSentinel && localStorage.getItem(keylabKey) === keylabSentinel);
    check('delete does not touch the open song', localStorage.getItem(CURRENT_KEY) === currentBefore);
    check('delete does not touch the help flag', localStorage.getItem(HELP_KEY) === helpBefore);
    try {
      if (pianoBefore == null) localStorage.removeItem(pianoKey);
      else localStorage.setItem(pianoKey, pianoBefore);
      if (keylabBefore == null) localStorage.removeItem(keylabKey);
      else localStorage.setItem(keylabKey, keylabBefore);
      if (slotsBefore == null) localStorage.removeItem(SLOTS_KEY);
      else localStorage.setItem(SLOTS_KEY, slotsBefore);
    } catch (err2) { /* ignore */ }
    return caches.open('beat-studio-v2').then(function (cache) {
      return Promise.all([cache.match('studio.js'), cache.match('index.html')]);
    }).then(function (hits) {
      check('delete does not clear the offline cache', !!(hits[0] && hits[1]));
    }).catch(function (err) {
      check('delete does not clear the offline cache', false, String(err && err.message ? err.message : err));
    });
  }
  function swCheck() {
    if (!('serviceWorker' in navigator)) return Promise.resolve({ ok: false, detail: 'no sw' });
    return navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(function () {
      return navigator.serviceWorker.ready;
    }).then(function () {
      return caches.open('beat-studio-v2');
    }).then(function (cache) {
      var files = ['index.html', 'studio.css', 'engine.js', 'studio.js', 'manifest.webmanifest', 'fonts/nunito.woff2'];
      return Promise.all(files.map(function (file) { return cache.match(file); })).then(function (hits) {
        var missing = files.filter(function (file, i) { return !hits[i]; });
        return { ok: missing.length === 0, detail: missing.length ? missing.join(',') : files.length + ' files' };
      });
    }).catch(function (err) {
      return { ok: false, detail: String(err && err.message ? err.message : err) };
    });
  }

  function boot() {
    project = loadCurrent() || freshProject();
    if (!trackById(project.selected)) project.selected = project.tracks[0].id;
    bind();
    paint();
    requestMidi();
    requestAnimationFrame(frame);
    var params = new URLSearchParams(location.search);
    var testing = params.get('selftest') === '1';
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(function () {
        return navigator.serviceWorker.ready;
      }).then(function () {
        $('offline').textContent = 'Saved on this computer. It works offline.';
      }).catch(function () {
        $('offline').textContent = 'Open this page once online, then it works offline.';
      });
    } else {
      $('offline').textContent = 'Open this page once online, then it works offline.';
    }
    if (!testing) {
      try {
        if (!localStorage.getItem(HELP_KEY)) $('help').showModal();
      } catch (err) { /* ignore */ }
    } else {
      selfTest();
    }
  }

  window.BeatStudio = {
    capture: function () { return capture(); },
    quantizePos: quantizePos,
    quantizeDur: quantizeDur,
    isAudible: isAudible,
    renderMix: renderMix,
    selfTest: selfTest,
    fresh: freshProject
  };

  boot();
})();
