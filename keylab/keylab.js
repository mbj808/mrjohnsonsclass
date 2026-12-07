/* KeyLab Synth Lab
   One browser synth, three on-screen controllers. The sound engine,
   presets, and MIDI path are shared. Only the picture and a few
   MiniLab-specific CC overrides change with the selector.

   KeyLab Essential 49 and 61 (original, not mk3) use the same factory
   map. From Arturia's KeyLab Essential manual (v1.0.3) and published
   maps of the factory User template:
   - Pads: notes 36–43 on channel 10. Manual §2.5 (Arturia calls 36 "C1").
   - Pitch bend and mod (CC 1) are fixed. Manual §2.2.
   - Knobs: 74, 71, 76, 77, 93, 18, 19, 16, and 17 for the ninth knob.
   - Faders 1–8: 73, 75, 79, 72, 80, 81, 82, 83.
     Fader 9 is Master: GM volume CC 7, plus CC 85.
   - DAW-map aliases: knobs CC 96–104, faders CC 105–113.
   - Transport is Mackie Control on the DAW port (manual §2.10):
     rewind 91, forward 92, stop 93, play 94, record 95, loop 86.
     HUI button pairs are accepted on that port too.
   The Analog Lab map does not use these CCs. Use a User map, or Learn.

   The 61-key bed starts on the same MIDI note as the 49 (note 36) and
   adds an octave on top. The manual does not publish a separate lowest
   note for the 61. Change MODELS.kl61.home if a unit starts elsewhere.

   MiniLab 3 factory messages (manual 1.0.5 and Arturia's
   "MiniLab 3 General Questions" chart). Arturia mode and User mode
   publish the same CC numbers:
   - Knobs 1–8: 74, 71, 76, 77, 93, 18, 19, 16. Manual §5.4.
     Those are the KeyLab's first eight knob CCs, so they already move
     Wave, Cutoff, Resonance, Filter Amt, LFO Rate, LFO Depth, Glide, Delay.
   - Faders: 82, 83, 85, 17 (Arturia names them Bass, Mid, Treble, Master).
     While MiniLab 3 is selected, ML_FADER_CC sends those to the amp
     envelope, the same jobs as KeyLab faders 1–4. Edit that object to
     retarget them. CC 17 is Master Volume in Analog Lab and Reverb on
     the KeyLab's ninth knob.
   - Pads, channel 10: bank A notes 36–43, bank B notes 44–51. Manual §4.4.
     The chart also lists pad CCs 102–109. The manual says the factory
     pads send notes, so this page follows the notes.
   - Pitch strip is pitch bend. Mod strip is CC 1. Manual §4.3.
   - Shift is CC 9. Main encoder is CC 114 (Arturia/User) and CC 28
     (DAW mode), from the same chart. Both turn the preset wheel.
   - The on-screen keyboard starts at note 48 (C3–C5). The manual does
     not print that default; 48 is the usual 25-key factory start.
     Change MODELS.ml3.home to move it.
*/
(function () {
  'use strict';

  const STORE = 'keylab-synth-lab-v1';
  const OCTAVES = [0, 12, 24, 36, 48, 60, 72];
  const ML_OCTAVES = [0, 12, 24, 36, 48, 60, 72, 84, 96];

  const MODELS = {
    kl49: { id: 'kl49', name: 'Arturia KeyLab Essential 49', short: 'Essential 49', family: 'keylab', keys: 49, home: 36, cIndex: 24, badge: 'KEYLAB ESSENTIAL 49' },
    kl61: { id: 'kl61', name: 'Arturia KeyLab Essential 61', short: 'Essential 61', family: 'keylab', keys: 61, home: 36, cIndex: 24, badge: 'KEYLAB ESSENTIAL 61' },
    ml3: { id: 'ml3', name: 'Arturia MiniLab 3', short: 'MiniLab 3', family: 'minilab', keys: 25, home: 48, cIndex: 12, badge: 'MINILAB 3' }
  };

  /* MiniLab 3 factory CCs. Edit these to retarget a control.
     Knob CCs match KeyLab knobs 1–8 and are listed so the labels stay honest.
     Fader CCs are Arturia's Bass / Mid / Treble / Master (82, 83, 85, 17).
     They drive the amp envelope while MiniLab 3 is the selected keyboard. */
  const ML_KNOB_CC = [74, 71, 76, 77, 93, 18, 19, 16];
  const ML_KNOB_NAME = ['Brightness', 'Timbre', 'Time', 'Movement', 'FX A', 'FX B', 'Delay', 'Reverb'];
  const ML_FADER_CC = { 82: 'ampA', 83: 'ampD', 85: 'ampS', 17: 'ampR' };
  const ML_FADER_NAME = { 82: 'Bass', 83: 'Mid', 85: 'Treble', 17: 'Master' };
  const ML_PAD_A = [36, 37, 38, 39, 40, 41, 42, 43];
  const ML_PAD_B = [44, 45, 46, 47, 48, 49, 50, 51];
  const ML_SHIFT_CC = 9;
  const ML_ENCODER_CC = [114, 28];
  const ML_SHIFT_LABELS = ['Arp', 'Bank', 'Mode', 'Loop', 'Stop', 'Play', 'Rec', 'Tap'];
  const PAD_HUES = [205, 262, 24, 330, 152, 48, 190, 8];

  const KNOBS = [
    { id: 'wave', label: 'Wave', hw: 'Cutoff', hw2: 'Pan 1', cc: [74, 96] },
    { id: 'cutoff', label: 'Cutoff', hw: 'Resonance', hw2: 'Pan 2', cc: [71, 97] },
    { id: 'resonance', label: 'Resonance', hw: 'LFO Rate', hw2: 'Pan 3', cc: [76, 98] },
    { id: 'filterAmt', label: 'Filter Amt', hw: 'LFO Amt', hw2: 'Pan 4', cc: [77, 99] },
    { id: 'lfoRate', label: 'LFO Rate', hw: 'Param 1', hw2: 'Pan 5', cc: [93, 100] },
    { id: 'lfoDepth', label: 'LFO Depth', hw: 'Param 2', hw2: 'Pan 6', cc: [18, 101] },
    { id: 'glide', label: 'Glide', hw: 'Param 3', hw2: 'Pan 7', cc: [19, 102] },
    { id: 'delay', label: 'Delay', hw: 'Param 4', hw2: 'Pan 8', cc: [16, 103] },
    { id: 'reverb', label: 'Reverb', hw: 'Param 5', hw2: '', cc: [17, 104] }
  ];
  const FADERS = [
    { id: 'ampA', label: 'Attack', group: 'amp', hw: 'Attack', hw2: 'CH 1', cc: [73, 105] },
    { id: 'ampD', label: 'Decay', group: 'amp', hw: 'Decay', hw2: 'CH 2', cc: [75, 106] },
    { id: 'ampS', label: 'Sustain', group: 'amp', hw: 'Sustain', hw2: 'CH 3', cc: [79, 107] },
    { id: 'ampR', label: 'Release', group: 'amp', hw: 'Release', hw2: 'CH 4', cc: [72, 108] },
    { id: 'filA', label: 'Attack', group: 'filter', hw: 'Attack', hw2: 'CH 5', cc: [80, 109] },
    { id: 'filD', label: 'Decay', group: 'filter', hw: 'Decay', hw2: 'CH 6', cc: [81, 110] },
    { id: 'filS', label: 'Sustain', group: 'filter', hw: 'Sustain', hw2: 'CH 7', cc: [82, 111] },
    { id: 'filR', label: 'Release', group: 'filter', hw: 'Release', hw2: 'CH 8', cc: [83, 112] },
    { id: 'master', label: 'Master', group: 'master', hw: 'Master', hw2: '', cc: [7, 85, 113] }
  ];
  const PARAMS = KNOBS.concat(FADERS);
  const PARAM_IDS = PARAMS.map(function (p) { return p.id; });

  const TRANSPORT = [
    { id: 'save', note: 80 },
    { id: 'undo', note: 81 },
    { id: 'punch', note: 87 },
    { id: 'metro', note: 89 },
    { id: 'loop', note: 86 },
    { id: 'rewind', note: 91 },
    { id: 'forward', note: 92 },
    { id: 'stop', note: 93 },
    { id: 'play', note: 94 },
    { id: 'record', note: 95 }
  ];
  const TRANSPORT_IDS = {};
  TRANSPORT.forEach(function (t) { TRANSPORT_IDS[t.id] = true; });

  const PAD_HW = ['Analog Lab', 'DAW', 'User 1', 'User 2', 'User 3', 'User 4', 'User 5', 'User 6'];
  const WAVES = [
    { name: 'Sine', type: 'sine', mix: 0 },
    { name: 'Triangle', type: 'triangle', mix: 0.18 },
    { name: 'Saw', type: 'sawtooth', mix: 0.28 },
    { name: 'Square', type: 'square', mix: 0.16 },
    { name: 'Warm', type: 'sawtooth', mix: 0.48 }
  ];

  const PRESETS = [
    { name: 'Warm Pad', short: 'Warm', cat: 'Pad',
      p: { wave: 112, cutoff: 58, resonance: 18, filterAmt: 46, lfoRate: 24, lfoDepth: 18, glide: 14, delay: 28, reverb: 64, ampA: 72, ampD: 70, ampS: 92, ampR: 84, filA: 60, filD: 74, filS: 48, filR: 80, master: 96 } },
    { name: 'Bass', short: 'Bass', cat: 'Bass',
      p: { wave: 64, cutoff: 36, resonance: 30, filterAmt: 58, lfoRate: 16, lfoDepth: 8, glide: 8, delay: 6, reverb: 16, ampA: 2, ampD: 42, ampS: 78, ampR: 28, filA: 2, filD: 48, filS: 28, filR: 34, master: 102 } },
    { name: 'Brass', short: 'Brass', cat: 'Brass',
      p: { wave: 70, cutoff: 62, resonance: 34, filterAmt: 82, lfoRate: 36, lfoDepth: 12, glide: 20, delay: 14, reverb: 34, ampA: 30, ampD: 48, ampS: 84, ampR: 42, filA: 38, filD: 56, filS: 58, filR: 46, master: 94 } },
    { name: 'Bells', short: 'Bells', cat: 'Bells',
      p: { wave: 6, cutoff: 104, resonance: 14, filterAmt: 28, lfoRate: 18, lfoDepth: 6, glide: 0, delay: 52, reverb: 60, ampA: 2, ampD: 68, ampS: 18, ampR: 90, filA: 2, filD: 58, filS: 12, filR: 84, master: 90 } },
    { name: 'Organ', short: 'Organ', cat: 'Keys',
      p: { wave: 38, cutoff: 92, resonance: 10, filterAmt: 8, lfoRate: 52, lfoDepth: 22, glide: 0, delay: 12, reverb: 30, ampA: 2, ampD: 8, ampS: 127, ampR: 16, filA: 2, filD: 16, filS: 90, filR: 18, master: 90 } },
    { name: 'Lead', short: 'Lead', cat: 'Lead',
      p: { wave: 78, cutoff: 84, resonance: 52, filterAmt: 64, lfoRate: 40, lfoDepth: 30, glide: 40, delay: 42, reverb: 26, ampA: 4, ampD: 36, ampS: 88, ampR: 34, filA: 8, filD: 46, filS: 62, filR: 38, master: 92 } },
    { name: 'Strings', short: 'Strings', cat: 'Strings',
      p: { wave: 108, cutoff: 66, resonance: 12, filterAmt: 34, lfoRate: 14, lfoDepth: 20, glide: 24, delay: 20, reverb: 74, ampA: 78, ampD: 64, ampS: 88, ampR: 86, filA: 72, filD: 68, filS: 54, filR: 82, master: 90 } },
    { name: 'Pluck', short: 'Pluck', cat: 'Pluck',
      p: { wave: 56, cutoff: 88, resonance: 38, filterAmt: 96, lfoRate: 10, lfoDepth: 4, glide: 0, delay: 38, reverb: 42, ampA: 1, ampD: 46, ampS: 0, ampR: 38, filA: 1, filD: 36, filS: 6, filR: 40, master: 94 } }
  ];

  const KEYMAP = { a: 0, w: 1, s: 2, e: 3, d: 4, f: 5, t: 6, g: 7, y: 8, h: 9, u: 10, j: 11, k: 12, o: 13, l: 14, p: 15, ';': 16, "'": 17 };

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function clamp7(v) { return clamp(Math.round(v), 0, 127); }
  function expMap(v, min, max) {
    const t = clamp(v, 0, 127) / 127;
    return min * Math.pow(max / min, t);
  }
  function waveIndex(v) { return Math.min(WAVES.length - 1, Math.floor((clamp(v, 0, 127) / 128) * WAVES.length)); }
  function cutoffHz(v) { return expMap(v, 70, 14000); }
  function qOf(v) { return 0.45 + (v / 127) * 11.5; }
  function envTime(v, min, max) { return v <= 1 ? min : expMap(v, min, max); }
  function lfoHz(v) { return expMap(Math.max(1, v), 0.08, 12); }
  function glideSec(v) { return v <= 1 ? 0 : (v / 127) * 0.45; }
  function detuneCents(v) {
    const w = waveIndex(v);
    const frac = (v % 26) / 25;
    return [0, 6, 8, 5, 16][w] + frac * 5;
  }
  function filterEnvHz(amount, vel) {
    const touch = 0.7 + 0.3 * (vel / 127);
    return (amount / 127) * 5200 * touch;
  }
  function noteName(n) {
    const names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
    return names[((n % 12) + 12) % 12] + (Math.floor(n / 12) - 1);
  }
  function midiFreq(note) { return 440 * Math.pow(2, (note - 69) / 12); }
  function defaultBindings() {
    const b = {};
    PARAMS.forEach(function (p) {
      b[p.id] = p.cc.map(function (cc) { return { type: 'cc', cc: cc }; });
    });
    b.mod = [{ type: 'cc', cc: 1 }];
    b.pitch = [{ type: 'bend' }];
    for (let i = 0; i < 8; i++) {
      b['pad' + i] = [
        { type: 'note', note: ML_PAD_A[i], channel: 9 },
        { type: 'note', note: ML_PAD_B[i], channel: 9 }
      ];
    }
    TRANSPORT.forEach(function (t) { b[t.id] = [{ type: 'note', note: t.note }]; });
    b.jog = [];
    return b;
  }

  const params = { mod: 0 };
  PRESETS[0].p && PARAM_IDS.forEach(function (id) { params[id] = PRESETS[0].p[id]; });
  let presetIndex = 0;
  let overrides = {};
  let favorites = {};
  let bindings = defaultBindings();
  let ccMap = new Map();
  let noteMap = new Map();
  let factoryCCMap = new Map();
  let keyBase = 36;
  let modelId = 'kl49';
  let modelManual = false;
  let padBank = 'a';
  let keyCount = 49;
  let hwReady = false;
  let shiftHeld = false;
  let holdOn = false;
  let metroBpm = 96;
  const taps = [];
  let keyObserver = null;
  let bendNorm = 0;
  let pedal = false;
  let mapSelect = false;
  let learn = { on: false, target: null };
  let chord = { on: false, capturing: false, notes: [], intervals: [0, 4, 7] };
  let trans = { on: false, value: 0, capturing: false, memory: 0 };
  let access = null;
  let singlePort = false;
  let ctx = null;
  let audioBuilt = false;
  let voiceBus, dry, delaySend, delay, delayFb, delayTone, reverbSend, reverb, comp, master;
  let pitchNode, lfo, lfoPitch, lfoFilter, analyser, scopeBuf;
  let lastFreq = 261.6;
  const voices = [];
  const holds = new Map();
  const sustainPending = new Set();
  const keyEls = [];
  const lit = new Map();
  const rel = {};
  let huiZone = -1;
  let jogPos = 64;
  const recentNotes = new Map();
  const keysDown = new Set();
  const chordRoots = new Map();

  const loop = {
    state: 'idle',
    events: [],
    seq: 1,
    length: 0,
    origin: 0,
    loopOn: true,
    metro: false,
    played: new Set(),
    nextClick: 0,
    beat: 0
  };

  const $ = function (sel) { return document.querySelector(sel); };
  const panel = $('#panel');
  const hw = $('#hw');
  const banner = $('#learn-banner');
  const bubble = $('#bubble');
  let scopeCanvas, lcd1, lcd2, loopFill, pitchRubber, modRubber, presetMenu, rangeLabel;

  function el(tag, attrs) {
    const n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'class') n.className = attrs[k];
      else if (k === 'text') n.textContent = attrs[k];
      else n.setAttribute(k, attrs[k]);
    });
    for (let i = 2; i < arguments.length; i++) {
      const c = arguments[i];
      if (c == null) continue;
      n.append(c.nodeType ? c : document.createTextNode(c));
    }
    return n;
  }

  function icon(name) {
    const paths = {
      chev: 'M7 10l5 5 5-5',
      star: 'M12 3.2l2.4 5.2 5.6.6-4.2 3.8 1.2 5.6L12 15.8 7 18.4l1.2-5.6L4 9l5.6-.6L12 3.2z',
      heart: 'M12 19s-7-4.4-7-8.5A3.5 3.5 0 0 1 12 8a3.5 3.5 0 0 1 7 2.5C19 14.6 12 19 12 19z',
      play: 'M8 5v14l12-7z',
      stop: 'M7 7h10v10H7z',
      rec: 'M12 8a4 4 0 1 0 .01 0z',
      rew: 'M11 7l-6 5 6 5V7zm8 0l-6 5 6 5V7z',
      ff: 'M5 7l6 5-6 5V7zm8 0l6 5-6 5V7z',
      loop: 'M17 2l4 4-4 4M3 12V9a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 12v3a4 4 0 0 1-4 4H3'
    };
    const wrap = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    wrap.setAttribute('viewBox', '0 0 24 24');
    wrap.setAttribute('width', '14');
    wrap.setAttribute('height', '14');
    wrap.setAttribute('aria-hidden', 'true');
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', paths[name] || '');
    p.setAttribute('fill', name === 'star' || name === 'heart' || name === 'play' || name === 'stop' || name === 'rec' ? 'currentColor' : 'none');
    p.setAttribute('stroke', 'currentColor');
    p.setAttribute('stroke-width', name === 'star' || name === 'heart' ? '0' : '2');
    p.setAttribute('stroke-linejoin', 'round');
    p.setAttribute('stroke-linecap', 'round');
    if (name === 'rec') p.setAttribute('fill', 'currentColor');
    wrap.append(p);
    return wrap;
  }

  function rebuildLookups() {
    ccMap = new Map();
    noteMap = new Map();
    Object.keys(bindings).forEach(function (id) {
      const list = bindings[id];
      if (!Array.isArray(list)) return;
      list.forEach(function (b) {
        if (b.type === 'cc') ccMap.set(b.cc, id);
        if (b.type === 'note') noteMap.set((b.channel == null ? '*' : b.channel) + ':' + b.note, id);
      });
    });
    document.querySelectorAll('[data-id]').forEach(function (node) {
      const id = node.getAttribute('data-id');
      const cc = primaryCC(id);
      const slot = node.querySelector('.cc');
      if (slot) slot.textContent = cc == null ? '' : 'CC ' + cc;
    });
  }
  function bindingCC(id) {
    const list = bindings[id] || [];
    const found = list.find(function (b) { return b.type === 'cc'; });
    return found ? found.cc : null;
  }
  function ccTarget(cc) {
    const current = ccMap.get(cc);
    const factory = factoryCCMap.get(cc);
    if (modelId === 'ml3' && current === factory) {
      if (Object.prototype.hasOwnProperty.call(ML_FADER_CC, cc)) return ML_FADER_CC[cc];
      if (ML_ENCODER_CC.indexOf(cc) >= 0) return 'jog';
    }
    return current;
  }
  function primaryCC(id) {
    if (modelId !== 'ml3') return bindingCC(id);
    const faderCCs = Object.keys(ML_FADER_CC);
    for (let i = 0; i < faderCCs.length; i++) {
      const cc = +faderCCs[i];
      if (ML_FADER_CC[cc] === id && ccTarget(cc) === id) return cc;
    }
    const ki = KNOBS.findIndex(function (k) { return k.id === id; });
    if (ki >= 0 && ki < ML_KNOB_CC.length && ccTarget(ML_KNOB_CC[ki]) === id) return ML_KNOB_CC[ki];
    const cc = bindingCC(id);
    if (cc != null && ccTarget(cc) !== id) return null;
    return cc;
  }
  function indexFactory() {
    factoryCCMap = new Map();
    const factory = defaultBindings();
    Object.keys(factory).forEach(function (id) {
      (factory[id] || []).forEach(function (b) {
        if (b.type === 'cc') factoryCCMap.set(b.cc, id);
      });
    });
  }
  function currentModel() { return MODELS[modelId] || MODELS.kl49; }
  function octaveList() { return currentModel().id === 'ml3' ? ML_OCTAVES : OCTAVES; }
  function modelFromName(name) {
    const n = String(name || '');
    if (/minilab\s*3/i.test(n)) return 'ml3';
    if (/keylab\s*essential\s*61/i.test(n)) return 'kl61';
    if (/keylab\s*essential/i.test(n)) return 'kl49';
    return null;
  }

  function buildPanel() {
    const top = el('div', { class: 'panel-top' });
    const block = el('div', { class: 'preset-block' });
    const mark = el('div', { class: 'mark', 'aria-hidden': 'true' });
    mark.innerHTML = '<svg width="32" height="32" viewBox="0 0 32 32"><path d="M6 24 L16 6 L26 24" fill="none" stroke="#2de2c8" stroke-width="2.4" stroke-linejoin="round"/><path d="M10.5 17.5h11" stroke="#ff8a3d" stroke-width="2.2" stroke-linecap="round"/></svg>';
    const meta = el('div');
    meta.append(el('div', { class: 'kicker', text: 'PRESET' }));
    const nameBtn = el('button', { type: 'button', class: 'preset-name', id: 'preset-name', 'aria-haspopup': 'listbox', 'aria-expanded': 'false' });
    nameBtn.append(document.createTextNode('Warm Pad'), icon('chev'));
    nameBtn.addEventListener('click', function () { toggleMenu(); });
    presetMenu = el('div', { class: 'menu', id: 'preset-menu', role: 'listbox', hidden: '' });
    PRESETS.forEach(function (pr, i) {
      const b = el('button', { type: 'button', role: 'option', 'data-preset': String(i) });
      b.append(document.createTextNode(pr.name));
      const fav = el('span', { class: 'fav', text: '♥' });
      fav.hidden = true;
      b.append(fav);
      b.addEventListener('click', function () { selectPreset(i); toggleMenu(false); });
      presetMenu.append(b);
    });
    const nav = el('div', { class: 'preset-nav' });
    nav.append(
      miniBtn('star', 'Save this sound onto the preset', onStar),
      miniBtn('heart', 'Favorite this preset', onHeart),
      miniBtn('text', 'Previous preset', function () { stepPreset(-1); }, '‹'),
      miniBtn('text', 'Next preset', function () { stepPreset(1); }, '›')
    );
    meta.append(nameBtn, nav);
    block.append(mark, meta, presetMenu);
    top.append(block);

    const scope = el('div', { class: 'scope-wrap' });
    scope.append(el('div', { class: 'scope-label', text: 'WAVEFORM' }), el('div', { class: 'scope-wave', id: 'scope-wave', text: 'Warm' }));
    scopeCanvas = el('canvas', { id: 'scope', 'aria-hidden': 'true' });
    scope.append(scopeCanvas);
    top.append(scope);

    const row = el('div', { class: 'knob-row' });
    KNOBS.forEach(function (k) { row.append(makeSynthKnob(k)); });
    top.append(row);

    const faders = el('div', { class: 'fader-row' });
    faders.append(makeFaderGroup('AMP ENVELOPE', 'amp', 4));
    faders.append(makeFaderGroup('FILTER', 'filter', 4));
    faders.append(makeFaderGroup('MASTER', 'master', 1));
    panel.append(top, faders);
    panel.append(el('p', { class: 'hint' },
      'Computer keys ', el('kbd', { text: 'A' }), ' ', el('kbd', { text: 'S' }), ' ', el('kbd', { text: 'D' }), ' ', el('kbd', { text: 'F' }), ' ', el('kbd', { text: 'G' }), ' ', el('kbd', { text: 'H' }), ' ', el('kbd', { text: 'J' }), ' ', el('kbd', { text: 'K' }), ' ', el('kbd', { text: 'L' }),
      ' play · ', el('kbd', { text: 'W' }), ' ', el('kbd', { text: 'E' }), ' ', el('kbd', { text: 'T' }), ' ', el('kbd', { text: 'Y' }), ' ', el('kbd', { text: 'U' }), ' ', el('kbd', { text: 'O' }),
      ' black keys · ', el('kbd', { text: 'Z' }), ' ', el('kbd', { text: 'X' }), ' octave · ', el('kbd', { text: 'Space' }), ' sustain'
    ));
  }

  function miniBtn(kind, title, fn, text) {
    const b = el('button', { type: 'button', class: 'mini' + (kind === 'heart' ? ' heart' : ''), title: title, 'aria-label': title });
    if (kind === 'star') { b.id = 'star-btn'; b.append(icon('star')); }
    else if (kind === 'heart') { b.id = 'heart-btn'; b.append(icon('heart')); }
    else b.textContent = text;
    b.addEventListener('click', fn);
    return b;
  }

  function makeSynthKnob(k) {
    const wrap = el('div', { class: 'sknob', 'data-id': k.id, title: k.label });
    const dial = el('div', {
      class: 'dial', role: 'slider', tabindex: '0', 'aria-label': k.label,
      'aria-valuemin': '0', 'aria-valuemax': '127', 'aria-valuenow': '0', 'data-ctrl': k.id
    });
    dial.append(el('div', { class: 'face' }));
    bindSlider(dial, k.id, true);
    wrap.append(dial, el('div', { class: 'name', text: k.label }), el('div', { class: 'cc', text: '' }));
    return wrap;
  }

  function makeFaderGroup(title, group, count) {
    const g = el('div', { class: 'fgroup' + (group === 'master' ? ' master' : '') });
    g.append(el('h2', { text: title }));
    const cols = el('div', { class: 'cols' });
    FADERS.filter(function (f) { return f.group === group; }).forEach(function (f) {
      const wrap = el('div', { class: 'sfader', 'data-id': f.id, title: title + ' ' + f.label });
      const track = el('div', {
        class: 'track', role: 'slider', tabindex: '0', 'aria-label': title + ' ' + f.label,
        'aria-valuemin': '0', 'aria-valuemax': '127', 'data-ctrl': f.id
      });
      track.append(el('div', { class: 'groove' }), el('div', { class: 'fill' }), el('div', { class: 'pcap' }));
      bindSlider(track, f.id, true);
      wrap.append(track, el('div', { class: 'name', text: f.label }), el('div', { class: 'cc', text: '' }));
      cols.append(wrap);
    });
    g.append(cols);
    return g;
  }

  function buildKeyLab(model) {
    const shell = el('div', { class: 'shell' + (model.keys > 49 ? ' keys-61' : '') });
    const grid = el('div', { class: 'hw-grid' });

    const wheels = el('div', { class: 'hw-col wheels' });
    wheels.append(makeWheel('pitch', 'Pitch'), makeWheel('mod', 'Mod'));
    grid.append(wheels);

    const oct = el('div', { class: 'hw-col octgrid' });
    oct.append(
      hwBtn('Chord', 'chord-btn', 'Hold, play a chord, release. Then one key plays that shape.'),
      hwBtn('Trans', 'trans-btn', 'Hold and tap a key to set how far the on-screen keys are transposed.'),
      hwBtn('Oct −', 'oct-down', 'Octave down'),
      hwBtn('Oct +', 'oct-up', 'Octave up'),
      el('div', { class: 'reset-label', text: 'RESET' })
    );
    grid.append(oct);

    const mapcol = el('div', { class: 'hw-col mapcol' });
    mapcol.append(
      hwBtn('Map Select', 'map-btn', 'On the KeyLab this picks Analog Lab, DAW, or a User map. Here it labels the pads.'),
      hwBtn('MIDI CH', 'midich-btn', 'On the KeyLab, hold MIDI CH and press a key to change channel.')
    );
    grid.append(mapcol);

    const pads = el('div', { class: 'pads', id: 'pads' });
    for (let i = 0; i < 8; i++) {
      const b = el('button', { type: 'button', class: 'pad', 'data-id': 'pad' + i, 'data-pad': String(i) });
      b.append(el('span', { class: 'idx', text: String(i + 1) }), el('span', { class: 'plab', text: PRESETS[i].short }));
      b.addEventListener('pointerdown', function (e) {
        if (learn.on) { arm(b.getAttribute('data-id')); e.preventDefault(); return; }
        ensureAudio();
        flashPad(i);
        selectPreset(i);
      });
      pads.append(b);
    }
    grid.append(pads);

    const daw = el('div', { class: 'hw-col daw' });
    const cmds = el('div', { class: 'cmds' });
    cmds.append(tbtn('save', 'Save', null), tbtn('undo', 'Undo', null), tbtn('punch', 'Punch', null), tbtn('metro', 'Metro', null));
    const t1 = el('div', { class: 'trow' });
    t1.append(tbtn('loop', '', 'loop'), tbtn('rewind', '', 'rew'), tbtn('forward', '', 'ff'));
    const t2 = el('div', { class: 'trow' });
    t2.append(tbtn('stop', '', 'stop'), tbtn('play', '', 'play'), tbtn('record', '', 'rec'));
    loopFill = el('span');
    daw.append(cmds, el('div', { class: 'tlabel', text: 'TRANSPORT' }), t1, t2, el('div', { class: 'loop-bar' }, loopFill));
    grid.append(daw);

    const browser = el('div', { class: 'hw-col browser' });
    const lcd = el('div', { class: 'lcd', 'aria-live': 'polite' });
    lcd1 = el('div', { class: 'l1', text: 'Warm Pad' });
    lcd2 = el('div', { class: 'l2', text: 'Pad' });
    lcd.append(lcd1, lcd2);
    const jog = el('button', { type: 'button', class: 'jog', id: 'jog', 'aria-label': 'Preset wheel', 'data-id': 'jog', title: 'Drag to change preset' });
    bindJog(jog);
    const left = el('div', { class: 'sidebtns' });
    left.append(hwBtn('Cat', 'cat-btn', 'Show the preset family'));
    const right = el('div', { class: 'sidebtns' });
    right.append(hwBtn('Preset', 'preset-hw', 'Open the preset list'), hwBtn('←', 'prev-hw', 'Previous preset'));
    const arrows = el('div', { class: 'arrowrow' });
    arrows.append(hwBtn('→', 'next-hw', 'Next preset'));
    const jogrow = el('div', { class: 'jogrow' });
    jogrow.append(left, jog, right);
    browser.append(lcd, jogrow, arrows);
    grid.append(browser);

    const parts = el('div', { class: 'hw-col parts' });
    parts.append(
      hwBtn('Part 1 / Next', 'part-next', 'Next preset'),
      hwBtn('Part 2 / Prev', 'part-prev', 'Previous preset'),
      hwBtn('Live / Bank', 'part-live', 'This page always plays the live synth macros.')
    );
    grid.append(parts);

    const enc = el('div', { class: 'hw-col enc' });
    const hk = el('div', { class: 'h-knobs' });
    KNOBS.forEach(function (k, i) {
      const wrap = el('div', { class: 'hknob', 'data-id': k.id, title: 'Knob ' + (i + 1) + ' · ' + k.hw + (k.hw2 ? ' / ' + k.hw2 : '') + ' · moves ' + k.label });
      const dial = el('div', { class: 'hdial', role: 'slider', tabindex: '0', 'aria-label': 'Knob ' + (i + 1) + ' ' + k.label, 'data-ctrl': k.id });
      bindSlider(dial, k.id, true);
      const lab = el('div', { class: 'hwlab' });
      lab.append(document.createTextNode(k.hw));
      if (k.hw2) lab.append(el('em', { text: k.hw2 }));
      wrap.append(dial, lab);
      hk.append(wrap);
    });
    const hf = el('div', { class: 'h-faders' });
    FADERS.forEach(function (f, i) {
      const wrap = el('div', { class: 'hfader', 'data-id': f.id, title: 'Fader ' + (i + 1) + ' · ' + f.hw + (f.hw2 ? ' / ' + f.hw2 : '') + ' · ' + (f.group === 'amp' ? 'Amp ' : f.group === 'filter' ? 'Filter ' : '') + f.label });
      const track = el('div', { class: 'htrack', role: 'slider', tabindex: '0', 'aria-label': 'Fader ' + (i + 1) + ' ' + f.label, 'data-ctrl': f.id });
      track.append(el('div', { class: 'stem' }), el('div', { class: 'hcap' }));
      bindSlider(track, f.id, true);
      const lab = el('div', { class: 'hwlab' });
      lab.append(document.createTextNode(f.hw));
      if (f.hw2) lab.append(el('em', { text: f.hw2 }));
      wrap.append(track, lab);
      hf.append(wrap);
    });
    enc.append(hk, hf);
    grid.append(enc);

    const line = el('div', { class: 'model-line' });
    line.append(el('span', { text: model.badge }), el('small', { id: 'range-label', text: '' }));
    rangeLabel = line.querySelector('#range-label');
    const bed = el('div', { class: 'keybed', id: 'keybed' });
    buildKeybed(bed, model.keys);
    shell.append(grid, line, bed);
    hw.append(shell);
    watchBed(bed);

    $('#chord-btn').addEventListener('pointerdown', function (e) {
      chord.capturing = true; chord.notes = []; e.currentTarget.setPointerCapture(e.pointerId);
    });
    $('#chord-btn').addEventListener('pointerup', function () {
      if (chord.notes.length) {
        const root = Math.min.apply(null, chord.notes);
        chord.intervals = Array.from(new Set(chord.notes.map(function (n) { return n - root; }))).sort(function (a, b) { return a - b; });
        chord.on = true;
      } else chord.on = !chord.on;
      chord.capturing = false;
      paintModes();
    });
    $('#trans-btn').addEventListener('pointerdown', function (e) {
      trans.capturing = true; e.currentTarget.setPointerCapture(e.pointerId);
    });
    $('#trans-btn').addEventListener('pointerup', function () {
      if (trans.capturing) {
        trans.on = !trans.on;
        if (trans.on && !trans.value) trans.value = trans.memory;
        trans.capturing = false;
        paintModes();
      }
    });
    $('#oct-down').addEventListener('click', function () { shiftOctave(-1); });
    $('#oct-up').addEventListener('click', function () { shiftOctave(1); });
    $('#map-btn').addEventListener('click', function () { mapSelect = !mapSelect; paintPads(); paintLCD(); $('#map-btn').classList.toggle('on', mapSelect); });
    $('#midich-btn').addEventListener('click', function () {
      lcd2.textContent = 'Hold MIDI CH + a key';
      flashBtn($('#midich-btn'));
    });
    $('#cat-btn').addEventListener('click', function () { lcd2.textContent = PRESETS[presetIndex].cat; flashBtn($('#cat-btn')); });
    $('#preset-hw').addEventListener('click', function () { toggleMenu(); flashBtn($('#preset-hw')); });
    $('#prev-hw').addEventListener('click', function () { stepPreset(-1); });
    $('#next-hw').addEventListener('click', function () { stepPreset(1); });
    $('#part-next').addEventListener('click', function () { stepPreset(1); flashBtn($('#part-next')); });
    $('#part-prev').addEventListener('click', function () { stepPreset(-1); flashBtn($('#part-prev')); });
    $('#part-live').classList.add('lit');
    $('#part-live').addEventListener('click', function () { lcd2.textContent = 'Live macros'; flashBtn($('#part-live')); });
  }

  function buildKeybed(bed, count) {
    const whites = el('div', { class: 'whites' });
    bed.append(whites);
    const blackIdx = [];
    for (let i = 0; i < count; i++) {
      const pc = i % 12;
      const black = pc === 1 || pc === 3 || pc === 6 || pc === 8 || pc === 10;
      if (black) { blackIdx.push(i); continue; }
      const key = el('button', { type: 'button', class: 'key white', 'data-index': String(i), 'aria-label': 'Key ' + (i + 1) });
      if (pc === 0) key.append(el('span', { class: 'cname', text: '' }));
      bindKey(key, i);
      whites.append(key);
      keyEls[i] = key;
    }
    blackIdx.forEach(function (i) {
      const key = el('button', { type: 'button', class: 'key black', 'data-index': String(i), 'aria-label': 'Key ' + (i + 1) });
      bindKey(key, i);
      bed.append(key);
      keyEls[i] = key;
    });
  }
  function watchBed(bed) {
    layoutBlacks();
    if (keyObserver) keyObserver.disconnect();
    keyObserver = null;
    if (window.ResizeObserver) {
      keyObserver = new ResizeObserver(layoutBlacks);
      keyObserver.observe(bed);
    }
  }

  function mountHardware() {
    if (keyObserver) { keyObserver.disconnect(); keyObserver = null; }
    hw.innerHTML = '';
    keyEls.length = 0;
    lcd1 = null;
    lcd2 = null;
    loopFill = null;
    pitchRubber = null;
    modRubber = null;
    rangeLabel = null;
    shiftHeld = false;
    const model = currentModel();
    keyCount = model.keys;
    hw.setAttribute('aria-label', model.name);
    document.body.dataset.keyboard = model.id;
    if (model.family === 'minilab') buildMiniLab(model);
    else buildKeyLab(model);
    hwReady = true;
    rebuildLookups();
    paintAll();
    paintOctave();
    paintPreset();
    paintPads();
    paintModes();
    paintTransport();
    paintLCD();
    updateSelector();
  }

  function buildMiniLab(model) {
    const shell = el('div', { class: 'shell model-ml3' });
    const top = el('div', { class: 'ml-top' });
    top.append(el('div', { class: 'ml-logo', text: 'ARTURIA' }));
    const knobs = el('div', { class: 'ml-knobs' });
    for (let i = 0; i < 8; i++) {
      const k = KNOBS[i];
      const wrap = el('div', {
        class: 'hknob',
        'data-id': k.id,
        title: 'Knob ' + (i + 1) + ' · CC ' + ML_KNOB_CC[i] + ' · ' + ML_KNOB_NAME[i] + ' · moves ' + k.label
      });
      const dial = el('div', {
        class: 'hdial', role: 'slider', tabindex: '0',
        'aria-label': 'Knob ' + (i + 1) + ' ' + k.label,
        'data-ctrl': k.id
      });
      bindSlider(dial, k.id, true);
      const lab = el('div', { class: 'hwlab' });
      lab.append(document.createTextNode(k.label));
      lab.append(el('em', { text: ML_KNOB_NAME[i] }));
      wrap.append(dial, lab);
      knobs.append(wrap);
    }
    top.append(knobs);
    shell.append(top);

    const mid = el('div', { class: 'ml-mid' });
    const padCol = el('div', { class: 'ml-padcol' });
    const pads = el('div', { class: 'pads rgb-pads', id: 'pads' });
    for (let i = 0; i < 8; i++) {
      const b = el('button', { type: 'button', class: 'pad rgb', 'data-id': 'pad' + i, 'data-pad': String(i) });
      b.append(el('span', { class: 'idx', text: String(i + 1) }), el('span', { class: 'plab', text: PRESETS[i].short }));
      b.addEventListener('pointerdown', function (e) {
        if (learn.on) { arm(b.getAttribute('data-id')); e.preventDefault(); return; }
        ensureAudio();
        if (shiftHeld) { minilabShiftPad(i); flashPad(i); return; }
        flashPad(i);
        selectPreset(i);
      });
      pads.append(b);
    }
    const banks = el('div', { class: 'bank', role: 'group', 'aria-label': 'Pad bank' });
    const bankA = el('button', { type: 'button', id: 'bank-a', text: 'Bank A', title: 'Pad notes 36–43, channel 10' });
    const bankB = el('button', { type: 'button', id: 'bank-b', text: 'Bank B', title: 'Pad notes 44–51, channel 10. Shift + pad 2 also switches banks.' });
    bankA.addEventListener('click', function () { setPadBank('a'); });
    bankB.addEventListener('click', function () { setPadBank('b'); });
    banks.append(bankA, bankB);
    padCol.append(pads, banks);

    const faders = el('div', { class: 'ml-faders' });
    const faderIds = ['ampA', 'ampD', 'ampS', 'ampR'];
    const faderLabels = ['Attack', 'Decay', 'Sustain', 'Release'];
    faderIds.forEach(function (id, i) {
      const cc = Object.keys(ML_FADER_CC).find(function (n) { return ML_FADER_CC[n] === id; });
      const wrap = el('div', {
        class: 'hfader',
        'data-id': id,
        title: 'Fader ' + (i + 1) + ' · CC ' + cc + ' · Arturia calls this ' + ML_FADER_NAME[cc] + ' · moves ' + faderLabels[i]
      });
      const track = el('div', {
        class: 'htrack', role: 'slider', tabindex: '0',
        'aria-label': 'Fader ' + (i + 1) + ' ' + faderLabels[i],
        'data-ctrl': id
      });
      track.append(el('div', { class: 'stem' }), el('div', { class: 'hcap' }));
      bindSlider(track, id, true);
      const lab = el('div', { class: 'hwlab' });
      lab.append(document.createTextNode(faderLabels[i]));
      lab.append(el('em', { text: ML_FADER_NAME[cc] }));
      wrap.append(track, lab);
      faders.append(wrap);
    });

    const nav = el('div', { class: 'ml-nav' });
    const lcd = el('div', { class: 'lcd', 'aria-live': 'polite' });
    lcd1 = el('div', { class: 'l1', text: 'Warm Pad' });
    lcd2 = el('div', { class: 'l2', text: 'Pad' });
    lcd.append(lcd1, lcd2);
    const jog = el('button', {
      type: 'button', class: 'jog', id: 'jog', 'aria-label': 'Main encoder',
      'data-id': 'jog', title: 'Main encoder · CC 114 · drag to change preset'
    });
    bindJog(jog);
    const shiftBtn = hwBtn('Shift', 'shift-btn', 'Hold for bank, transport, chord, and semitone transpose.');
    shiftBtn.addEventListener('pointerdown', function (e) {
      shiftBtn.setPointerCapture(e.pointerId);
      setShift(true);
    });
    const shiftUp = function () { setShift(false); };
    shiftBtn.addEventListener('pointerup', shiftUp);
    shiftBtn.addEventListener('pointercancel', shiftUp);
    const holdBtn = hwBtn('Hold', 'hold-btn', 'Keeps notes ringing until you press Hold again. Shift + Hold sets a chord.');
    holdBtn.addEventListener('pointerdown', function (e) {
      if (shiftHeld) {
        chord.capturing = true;
        chord.notes = [];
        holdBtn.setPointerCapture(e.pointerId);
        return;
      }
      ensureAudio();
      setHold(!holdOn);
    });
    holdBtn.addEventListener('pointerup', function () {
      if (!chord.capturing) return;
      if (chord.notes.length) {
        const root = Math.min.apply(null, chord.notes);
        chord.intervals = Array.from(new Set(chord.notes.map(function (n) { return n - root; }))).sort(function (a, b) { return a - b; });
        chord.on = true;
      } else chord.on = !chord.on;
      chord.capturing = false;
      paintModes();
      if (lcd2) lcd2.textContent = chord.on ? 'Chord on' : 'Chord off';
    });
    const mods = el('div', { class: 'ml-mods' });
    mods.append(shiftBtn, holdBtn);
    nav.append(lcd, jog, mods);
    mid.append(padCol, faders, nav);
    shell.append(mid);

    const line = el('div', { class: 'model-line' });
    line.append(el('span', { text: model.badge }), el('small', { id: 'range-label', text: '' }));
    rangeLabel = line.querySelector('#range-label');
    shell.append(line);

    const keys = el('div', { class: 'ml-keys' });
    const strips = el('div', { class: 'ml-strips' });
    strips.append(makeWheel('pitch', 'Pitch', 'strip'), makeWheel('mod', 'Mod', 'strip'));
    const oct = el('div', { class: 'ml-oct' });
    oct.append(
      hwBtn('Oct −', 'oct-down', 'Octave down. With Shift, one semitone down.'),
      hwBtn('Oct +', 'oct-up', 'Octave up. With Shift, one semitone up.')
    );
    const bed = el('div', { class: 'keybed slim', id: 'keybed' });
    buildKeybed(bed, model.keys);
    keys.append(strips, oct, bed);
    shell.append(keys);
    hw.append(shell);
    watchBed(bed);

    $('#oct-down').addEventListener('click', function () {
      if (shiftHeld) nudgeSemitone(-1);
      else shiftOctave(-1);
    });
    $('#oct-up').addEventListener('click', function () {
      if (shiftHeld) nudgeSemitone(1);
      else shiftOctave(1);
    });
    if (holdOn) $('#hold-btn').classList.add('on');
  }

  function updateSelector() {
    document.querySelectorAll('.segment [data-model]').forEach(function (btn) {
      const on = btn.getAttribute('data-model') === modelId;
      btn.setAttribute('aria-checked', on ? 'true' : 'false');
      btn.tabIndex = on ? 0 : -1;
    });
  }
  function setModel(id, reason) {
    if (!MODELS[id]) return;
    if (reason === 'auto' && modelManual) return;
    if (reason === 'manual') modelManual = true;
    if (id === modelId && hwReady) {
      updateSelector();
      if (reason === 'manual') saveSoon();
      return;
    }
    if (hwReady) {
      releaseComputerKeys();
      chord.capturing = false;
      trans.capturing = false;
      holdOn = false;
      panic();
    }
    modelId = id;
    if (reason === 'manual' || reason === 'auto') keyBase = MODELS[id].home;
    mountHardware();
    logMidi('Showing ' + MODELS[id].name, true);
    if (reason === 'manual' || reason === 'auto') saveSoon();
  }
  function wireSelector() {
    const radios = Array.prototype.slice.call(document.querySelectorAll('.segment [data-model]'));
    radios.forEach(function (btn, i) {
      btn.addEventListener('click', function () { setModel(btn.getAttribute('data-model'), 'manual'); });
      btn.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        e.preventDefault();
        e.stopPropagation();
        const dir = e.key === 'ArrowRight' ? 1 : -1;
        const next = radios[(i + dir + radios.length) % radios.length];
        next.focus();
        setModel(next.getAttribute('data-model'), 'manual');
      });
    });
  }
  function setShift(on) {
    shiftHeld = !!on;
    const b = $('#shift-btn');
    if (b) b.classList.toggle('on', shiftHeld);
    if (currentModel().family === 'minilab') paintPads();
  }
  function setPadBank(bank) {
    padBank = bank === 'b' ? 'b' : 'a';
    paintPads();
    if (lcd2 && currentModel().id === 'ml3') lcd2.textContent = padBank === 'b' ? 'Pad bank B' : 'Pad bank A';
    saveSoon();
  }
  function setHold(on) {
    holdOn = !!on;
    setPedal(holdOn);
    const b = $('#hold-btn');
    if (b) b.classList.toggle('on', holdOn);
    if (lcd2 && currentModel().id === 'ml3') lcd2.textContent = holdOn ? 'Hold on' : 'Hold off';
  }
  function minilabShiftPad(i) {
    if (i === 0) { if (lcd2) lcd2.textContent = 'No arpeggiator on this page'; return; }
    if (i === 1) { setPadBank(padBank === 'a' ? 'b' : 'a'); return; }
    if (i === 2) { if (lcd2) lcd2.textContent = 'Using the Arturia MIDI map'; return; }
    if (i === 3) { triggerTransport('loop'); return; }
    if (i === 4) { triggerTransport('stop'); return; }
    if (i === 5) { triggerTransport('play'); return; }
    if (i === 6) { triggerTransport('record'); return; }
    if (i === 7) tapTempo();
  }
  function tapTempo() {
    const now = performance.now();
    taps.push(now);
    while (taps.length && now - taps[0] > 2800) taps.shift();
    if (taps.length >= 2) {
      const dt = (taps[taps.length - 1] - taps[0]) / (taps.length - 1);
      metroBpm = clamp(Math.round(60000 / dt), 40, 240);
    }
    loop.metro = true;
    paintTransport();
    if (lcd2) lcd2.textContent = 'Tap ' + metroBpm + ' bpm';
  }
  function nudgeSemitone(dir) {
    const next = clamp((trans.on ? trans.value : 0) + dir, -11, 11);
    trans.value = next;
    trans.memory = next;
    trans.on = next !== 0;
    paintModes();
    paintOctave();
    if (lcd2) lcd2.textContent = trans.on ? ('Transpose ' + (next > 0 ? '+' : '') + next) : 'Transpose off';
    saveSoon();
  }
  function showOnScreen(id) {
    if (!lcd1 || currentModel().id !== 'ml3') return;
    if (id === 'mod') { lcd1.textContent = 'Mod'; lcd2.textContent = formatParam('mod'); return; }
    const p = PARAMS.find(function (x) { return x.id === id; });
    if (!p) return;
    lcd1.textContent = p.label;
    lcd2.textContent = formatParam(id);
  }

  function hwBtn(label, id, title) {
    const b = el('button', { type: 'button', class: 'hbtn', id: id, title: title, text: label });
    return b;
  }
  function tbtn(id, label, iconName) {
    const b = el('button', {
      type: 'button', class: 'tbtn' + (id === 'record' ? ' rec' : ''), id: 't-' + id,
      'data-id': id, 'aria-label': label || id, title: label || id
    });
    if (iconName) b.append(icon(iconName));
    else b.textContent = label;
    b.addEventListener('pointerdown', function (e) {
      if (learn.on) { arm(id); e.preventDefault(); return; }
      ensureAudio();
      triggerTransport(id);
      if (id === 'rewind' || id === 'forward' || id === 'stop' || id === 'save' || id === 'undo' || id === 'punch') flashBtn(b);
    });
    return b;
  }
  function flashBtn(node) {
    if (!node) return;
    node.classList.add('hit');
    setTimeout(function () { node.classList.remove('hit'); }, 140);
  }

  function makeWheel(which, label, extra) {
    const w = el('div', { class: 'wheel' + (extra ? ' ' + extra : '') });
    const slot = el('div', {
      class: 'slot', role: 'slider', tabindex: '0', 'aria-label': label + ' wheel',
      'data-wheel': which, 'aria-valuemin': which === 'pitch' ? '-2' : '0', 'aria-valuemax': which === 'pitch' ? '2' : '127'
    });
    const rubber = el('div', { class: 'rubber' });
    slot.append(rubber);
    if (which === 'pitch') pitchRubber = rubber; else modRubber = rubber;
    slot.addEventListener('pointerdown', function (e) {
      if (learn.on) { arm(which === 'pitch' ? 'pitch' : 'mod'); e.preventDefault(); return; }
      ensureAudio();
      slot.setPointerCapture(e.pointerId);
      const move = function (ev) { wheelAt(which, slot, ev.clientY); };
      move(e);
      slot.addEventListener('pointermove', move);
      const up = function () {
        slot.removeEventListener('pointermove', move);
        slot.removeEventListener('pointerup', up);
        if (which === 'pitch') springPitch();
      };
      slot.addEventListener('pointerup', up);
    });
    slot.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
      e.preventDefault();
      ensureAudio();
      const dir = e.key === 'ArrowUp' ? 1 : -1;
      if (which === 'pitch') { bendNorm = clamp(bendNorm + dir * 0.15, -1, 1); applyBend(); paintWheels(); }
      else setParam('mod', params.mod + dir * 8);
    });
    slot.addEventListener('keyup', function (e) {
      if (which === 'pitch' && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) springPitch();
    });
    w.append(slot, el('span', { text: label }));
    return w;
  }
  function wheelAt(which, slot, clientY) {
    const r = slot.getBoundingClientRect();
    const norm = clamp(1 - (clientY - r.top) / r.height, 0, 1);
    if (which === 'pitch') { bendNorm = norm * 2 - 1; applyBend(); }
    else setParam('mod', norm * 127);
    paintWheels();
  }
  function springPitch() {
    const start = performance.now();
    const from = bendNorm;
    function step(now) {
      const t = Math.min(1, (now - start) / 180);
      bendNorm = from * (1 - t);
      applyBend();
      paintWheels();
      if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function bindSlider(node, id) {
    function start(e) {
      if (learn.on) { arm(id); e.preventDefault(); return; }
      ensureAudio();
      node.setPointerCapture && node.setPointerCapture(e.pointerId);
      const originY = e.clientY;
      const origin = params[id];
      const isFader = node.classList.contains('track') || node.classList.contains('htrack');
      const height = node.getBoundingClientRect().height || 120;
      const move = function (ev) {
        const span = ev.shiftKey ? 420 : (isFader ? Math.max(90, height) : 170);
        const next = origin + (originY - ev.clientY) / span * 127;
        setParam(id, next);
        showBubble(ev.clientX, ev.clientY, id);
      };
      move(e);
      const up = function () {
        node.removeEventListener('pointermove', move);
        node.removeEventListener('pointerup', up);
        bubble.hidden = true;
      };
      node.addEventListener('pointermove', move);
      node.addEventListener('pointerup', up);
    }
    node.addEventListener('pointerdown', start);
    node.addEventListener('keydown', function (e) {
      const dir = e.key === 'ArrowUp' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowDown' || e.key === 'ArrowLeft' ? -1 : 0;
      if (!dir) return;
      e.preventDefault();
      e.stopPropagation();
      ensureAudio();
      setParam(id, params[id] + dir * (e.shiftKey ? 1 : 4));
    });
    node.addEventListener('dblclick', function () {
      const base = (overrides[presetIndex] || PRESETS[presetIndex].p)[id];
      if (base != null) setParam(id, base);
    });
  }

  function bindJog(jog) {
    let lastY = 0;
    let acc = 0;
    jog.addEventListener('pointerdown', function (e) {
      if (learn.on) { arm('jog'); e.preventDefault(); return; }
      jog.setPointerCapture(e.pointerId);
      lastY = e.clientY; acc = 0;
      const move = function (ev) {
        acc += lastY - ev.clientY;
        lastY = ev.clientY;
        jog.style.setProperty('--jog', (acc * 2) + 'deg');
        while (acc > 18) { acc -= 18; stepPreset(1); }
        while (acc < -18) { acc += 18; stepPreset(-1); }
      };
      const up = function () {
        jog.removeEventListener('pointermove', move);
        jog.removeEventListener('pointerup', up);
      };
      jog.addEventListener('pointermove', move);
      jog.addEventListener('pointerup', up);
    });
  }

  function bindKey(key, index) {
    key.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      ensureAudio();
      key.setPointerCapture(e.pointerId);
      pressIndex(index, e.shiftKey ? 70 : 108, true);
      const up = function () {
        releaseIndex(index);
        key.removeEventListener('pointerup', up);
        key.removeEventListener('pointercancel', up);
      };
      key.addEventListener('pointerup', up);
      key.addEventListener('pointercancel', up);
    });
  }
  function localNoteFromIndex(index) {
    let n = keyBase + index;
    if (trans.on) n += trans.value;
    return clamp(n, 0, 127);
  }
  function pressIndex(index, vel, fromPointer) {
    const note = localNoteFromIndex(index);
    if (trans.capturing) {
      const center = keyBase + currentModel().cIndex;
      trans.value = clamp(note - center, -11, 11);
      trans.memory = trans.value;
      trans.on = trans.value !== 0;
      trans.capturing = false;
      paintModes();
      lcd2.textContent = trans.on ? ('Transpose ' + (trans.value > 0 ? '+' : '') + trans.value) : 'Transpose off';
      return;
    }
    if (chord.capturing) chord.notes.push(note);
    if (chord.on && !chord.capturing) playChord(note, vel);
    else soundOn(note, vel, 'live');
  }
  function releaseIndex(index) {
    const note = localNoteFromIndex(index);
    if (chordRoots.has(note)) {
      chordRoots.get(note).forEach(function (n) { soundOff(n, 'live'); });
      chordRoots.delete(note);
    } else soundOff(note, 'live');
  }
  function playChord(root, vel) {
    const notes = chord.intervals.map(function (iv) { return clamp(root + iv, 0, 127); });
    chordRoots.set(root, notes);
    notes.forEach(function (n) { soundOn(n, vel, 'live'); });
  }

  const BLACK_AFTER = { 1: 0, 3: 1, 6: 3, 8: 4, 10: 5 };
  function layoutBlacks() {
    const bed = $('#keybed');
    if (!bed) return;
    const whites = bed.querySelectorAll('.key.white');
    if (!whites.length) return;
    const bedRect = bed.getBoundingClientRect();
    const w = whites[0].getBoundingClientRect().width;
    bed.querySelectorAll('.key.black').forEach(function (key) {
      const index = +key.getAttribute('data-index');
      const oct = Math.floor(index / 12);
      const whiteIndex = oct * 7 + BLACK_AFTER[index % 12];
      const wk = whites[whiteIndex];
      if (!wk) return;
      const r = wk.getBoundingClientRect();
      const bw = Math.max(8, w * 0.62);
      key.style.width = bw + 'px';
      key.style.left = (r.right - bedRect.left - bw / 2) + 'px';
    });
  }

  function shiftOctave(dir) {
    const stops = octaveList();
    const i = stops.indexOf(keyBase);
    const next = stops[clamp(i + dir, 0, stops.length - 1)];
    if (next === keyBase) return;
    releaseComputerKeys();
    keyBase = next;
    paintOctave();
    repaintKeys();
    saveSoon();
  }
  function paintOctave() {
    const steps = Math.round((keyBase - currentModel().home) / 12);
    const down = $('#oct-down');
    const up = $('#oct-up');
    if (!down) return;
    down.classList.remove('blink', 'blink-slow', 'blink-fast', 'lit');
    up.classList.remove('blink', 'blink-slow', 'blink-fast', 'lit');
    const speed = Math.abs(steps) >= 3 ? 'blink-fast' : Math.abs(steps) === 2 ? 'blink' : 'blink-slow';
    if (steps > 0) up.classList.add('lit', speed);
    if (steps < 0) down.classList.add('lit', speed);
    if (rangeLabel) rangeLabel.textContent = noteName(keyBase) + ' – ' + noteName(keyBase + keyCount - 1);
    document.querySelectorAll('.key').forEach(function (key) {
      const index = +key.getAttribute('data-index');
      const name = noteName(keyBase + index);
      key.setAttribute('aria-label', name);
      const cname = key.querySelector('.cname');
      if (cname) cname.textContent = name;
    });
    if (currentModel().id === 'ml3' && down && up) {
      down.classList.toggle('semi', trans.on && trans.value < 0);
      up.classList.toggle('semi', trans.on && trans.value > 0);
    }
  }

  /* ---------- audio ---------- */
  function ensureAudio() {
    if (!audioBuilt) buildAudio();
    if (ctx && ctx.state !== 'running') {
      const pending = ctx.resume();
      if (pending && pending.then) pending.then(function () { $('#unlock').hidden = true; });
    }
    if (ctx && ctx.state === 'running') $('#unlock').hidden = true;
    return ctx;
  }
  function buildAudio() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC({ latencyHint: 'interactive' });
    voiceBus = ctx.createGain();
    voiceBus.gain.value = 1;
    dry = ctx.createGain();
    dry.gain.value = 0.92;
    delay = ctx.createDelay(1.2);
    delay.delayTime.value = 0.3;
    delayFb = ctx.createGain();
    delayFb.gain.value = 0.2;
    delayTone = ctx.createBiquadFilter();
    delayTone.type = 'lowpass';
    delayTone.frequency.value = 3200;
    delaySend = ctx.createGain();
    delaySend.gain.value = 0;
    reverbSend = ctx.createGain();
    reverbSend.gain.value = 0;
    reverb = ctx.createConvolver();
    reverb.buffer = makeImpulse();
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -12;
    comp.knee.value = 10;
    comp.ratio.value = 3.2;
    comp.attack.value = 0.004;
    comp.release.value = 0.18;
    master = ctx.createGain();
    pitchNode = ctx.createConstantSource();
    pitchNode.offset.value = 0;
    pitchNode.start();
    lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 3;
    lfoPitch = ctx.createGain();
    lfoPitch.gain.value = 0;
    lfoFilter = ctx.createGain();
    lfoFilter.gain.value = 0;
    lfo.connect(lfoPitch);
    lfo.connect(lfoFilter);
    lfo.start();
    analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = 0.72;
    scopeBuf = new Uint8Array(analyser.fftSize);
    voiceBus.connect(dry);
    voiceBus.connect(delaySend);
    voiceBus.connect(reverbSend);
    voiceBus.connect(analyser);
    dry.connect(comp);
    delaySend.connect(delay);
    delay.connect(delayTone);
    delayTone.connect(delayFb);
    delayFb.connect(delay);
    delayTone.connect(comp);
    reverbSend.connect(reverb);
    reverb.connect(comp);
    comp.connect(master);
    master.connect(ctx.destination);
    audioBuilt = true;
    updateLfo();
    updateFx();
    if (!loop.ticking) { loop.ticking = true; requestAnimationFrame(loopTick); }
  }
  function makeImpulse() {
    const rate = ctx.sampleRate;
    const len = Math.floor(rate * 2.3);
    const buf = ctx.createBuffer(2, len, rate);
    for (let c = 0; c < 2; c++) {
      const data = buf.getChannelData(c);
      for (let i = 0; i < len; i++) {
        const t = i / len;
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 2.7) * (c ? 0.9 : 1);
      }
    }
    return buf;
  }
  function applyBend() {
    if (!audioBuilt) return;
    pitchNode.offset.setTargetAtTime(bendNorm * 200, ctx.currentTime, 0.012);
  }
  function updateLfo() {
    if (!audioBuilt) return;
    const now = ctx.currentTime;
    lfo.frequency.setTargetAtTime(lfoHz(params.lfoRate), now, 0.04);
    const depth = params.lfoDepth / 127;
    const mod = params.mod / 127;
    lfoPitch.gain.setTargetAtTime(depth * 28 + mod * 75, now, 0.03);
    lfoFilter.gain.setTargetAtTime(depth * 980, now, 0.03);
  }
  function updateFx() {
    if (!audioBuilt) return;
    const now = ctx.currentTime;
    const d = params.delay / 127;
    const r = params.reverb / 127;
    delaySend.gain.setTargetAtTime(d * 0.42, now, 0.03);
    delayFb.gain.setTargetAtTime(Math.min(0.55, d * 0.5), now, 0.04);
    delay.delayTime.setTargetAtTime(0.16 + d * 0.32, now, 0.05);
    reverbSend.gain.setTargetAtTime(r * 0.62, now, 0.04);
    master.gain.setTargetAtTime(Math.pow(params.master / 127, 1.4) * 0.9, now, 0.02);
  }
  function updateTone() {
    if (!audioBuilt) return;
    const now = ctx.currentTime;
    const hz = cutoffHz(params.cutoff);
    const q = qOf(params.resonance);
    const wave = WAVES[waveIndex(params.wave)];
    voices.forEach(function (v) {
      if (v.stopped) return;
      v.filter.frequency.setTargetAtTime(hz, now, 0.03);
      v.filter.Q.setTargetAtTime(q, now, 0.03);
      v.envAmt.gain.setTargetAtTime(filterEnvHz(params.filterAmt, v.vel), now, 0.03);
      if (v.osc.type !== wave.type) {
        v.amp.gain.setTargetAtTime(0.0001, now, 0.005);
        v.osc.type = wave.type;
        v.osc2.type = wave.type === 'sine' ? 'triangle' : wave.type;
        v.amp.gain.setTargetAtTime(Math.max(0.0001, v.peak * (params.ampS / 127)), now + 0.02, 0.02);
      }
      v.osc2.detune.setTargetAtTime(detuneCents(params.wave), now, 0.03);
      v.osc2Gain.gain.setTargetAtTime(wave.mix, now, 0.03);
    });
    const sw = $('#scope-wave');
    if (sw) sw.textContent = wave.name;
  }

  function soundOn(note, vel, source, when) {
    if (!ensureAudio()) return;
    vel = clamp(vel || 100, 1, 127);
    const t = when && when > ctx.currentTime ? when : ctx.currentTime;
    let h = holds.get(note);
    if (!h) h = { live: 0, loop: 0, voice: null };
    if (source === 'live') h.live = 1;
    else h.loop += 1;
    if (h.voice && !h.voice.stopped) killVoice(h.voice);
    const v = startVoice(note, vel, t);
    v.source = source;
    h.voice = v;
    holds.set(note, h);
    voices.push(v);
    lit.set(note, vel);
    paintKey(note);
    if (source === 'live' && (loop.state === 'rec' || loop.state === 'dub')) recordEvent(note, vel, true);
    if (voices.length > 32) {
      const old = voices.find(function (x) { return x.stopped; }) || voices[0];
      killVoice(old);
    }
  }
  function soundOff(note, source, when) {
    const h = holds.get(note);
    if (!h) { lit.delete(note); paintKey(note); return; }
    if (source === 'live' && pedal && h.live) {
      sustainPending.add(note);
      return;
    }
    if (source === 'live') h.live = 0;
    else h.loop = Math.max(0, h.loop - 1);
    const recording = source === 'live' && (loop.state === 'rec' || loop.state === 'dub');
    if (h.live + h.loop <= 0) {
      if (h.voice) releaseVoice(h.voice, when);
      holds.delete(note);
      lit.delete(note);
      paintKey(note);
      if (recording) recordEvent(note, 0, false);
    }
  }
  function startVoice(note, vel, t) {
    const freq = midiFreq(note);
    const wave = WAVES[waveIndex(params.wave)];
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const osc2Gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const amp = ctx.createGain();
    const env = ctx.createConstantSource();
    const envAmt = ctx.createGain();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoffHz(params.cutoff), t);
    filter.Q.setValueAtTime(qOf(params.resonance), t);
    osc.type = wave.type;
    osc2.type = wave.type === 'sine' ? 'triangle' : wave.type;
    const from = Math.max(30, lastFreq || freq);
    const glide = glideSec(params.glide);
    osc.frequency.setValueAtTime(from, t);
    osc2.frequency.setValueAtTime(from, t);
    if (glide > 0.004 && Math.abs(from - freq) > 0.5) {
      osc.frequency.exponentialRampToValueAtTime(freq, t + glide);
      osc2.frequency.exponentialRampToValueAtTime(freq, t + glide);
    } else {
      osc.frequency.setValueAtTime(freq, t);
      osc2.frequency.setValueAtTime(freq, t);
    }
    lastFreq = freq;
    osc2.detune.setValueAtTime(detuneCents(params.wave), t);
    osc2Gain.gain.setValueAtTime(wave.mix, t);
    pitchNode.connect(osc.detune);
    pitchNode.connect(osc2.detune);
    lfoPitch.connect(osc.detune);
    lfoPitch.connect(osc2.detune);
    lfoFilter.connect(filter.frequency);
    env.connect(envAmt);
    envAmt.connect(filter.frequency);
    envAmt.gain.setValueAtTime(filterEnvHz(params.filterAmt, vel), t);
    const fa = envTime(params.filA, 0.004, 2.8);
    const fd = envTime(params.filD, 0.03, 3);
    const fs = Math.max(0.0001, params.filS / 127);
    env.offset.setValueAtTime(0.0001, t);
    env.offset.linearRampToValueAtTime(1, t + Math.max(0.005, fa));
    env.offset.linearRampToValueAtTime(fs, t + Math.max(0.005, fa) + Math.max(0.02, fd));
    const peak = Math.pow(vel / 127, 1.25) * 0.2;
    const aa = envTime(params.ampA, 0.004, 3);
    const ad = envTime(params.ampD, 0.03, 3.2);
    const as = Math.max(0.0001, (params.ampS / 127) * peak);
    const t1 = t + Math.max(0.005, aa);
    const t2 = t1 + Math.max(0.02, ad);
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak), t1);
    amp.gain.exponentialRampToValueAtTime(as, t2);
    osc.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    filter.connect(amp);
    amp.connect(voiceBus);
    osc.start(t);
    osc2.start(t);
    env.start(t);
    return { note: note, vel: vel, osc: osc, osc2: osc2, osc2Gain: osc2Gain, filter: filter, amp: amp, env: env, envAmt: envAmt, peak: peak, stopped: false };
  }
  function releaseVoice(v, when) {
    if (!v || v.stopped || !ctx) return;
    v.stopped = true;
    const t = Math.max(ctx.currentTime, when || ctx.currentTime);
    const rel = envTime(params.ampR, 0.03, 4.5);
    const frel = envTime(params.filR, 0.03, 3.5);
    const g = Math.max(0.0001, v.amp.gain.value || 0.0001);
    v.amp.gain.cancelScheduledValues(t);
    v.amp.gain.setValueAtTime(g, t);
    v.amp.gain.exponentialRampToValueAtTime(0.0001, t + rel);
    const eo = Math.max(0.0001, v.env.offset.value || 0.0001);
    v.env.offset.cancelScheduledValues(t);
    v.env.offset.setValueAtTime(eo, t);
    v.env.offset.exponentialRampToValueAtTime(0.0001, t + frel);
    const stopAt = t + Math.max(rel, frel) + 0.06;
    try { v.osc.stop(stopAt); v.osc2.stop(stopAt); v.env.stop(stopAt); } catch (err) { /* already stopped */ }
    setTimeout(function () { disconnectVoice(v); }, Math.max(40, (stopAt - ctx.currentTime) * 1000 + 30));
  }
  function killVoice(v) {
    if (!v || v.stopped) return;
    v.stopped = true;
    const t = ctx ? ctx.currentTime : 0;
    try {
      v.amp.gain.cancelScheduledValues(t);
      v.amp.gain.setTargetAtTime(0.0001, t, 0.008);
      v.osc.stop(t + 0.03);
      v.osc2.stop(t + 0.03);
      v.env.stop(t + 0.03);
    } catch (err) { /* already stopped */ }
    setTimeout(function () { disconnectVoice(v); }, 80);
  }
  function disconnectVoice(v) {
    [v.osc, v.osc2, v.osc2Gain, v.filter, v.amp, v.env, v.envAmt].forEach(function (n) {
      try { n.disconnect(); } catch (err) { /* gone */ }
    });
    const i = voices.indexOf(v);
    if (i >= 0) voices.splice(i, 1);
  }
  function setPedal(down) {
    pedal = down;
    if (!down) {
      Array.from(sustainPending).forEach(function (note) { soundOff(note, 'live'); });
      sustainPending.clear();
    }
  }
  function panic() {
    sustainPending.clear();
    pedal = false;
    Array.from(holds.keys()).forEach(function (note) {
      const h = holds.get(note);
      if (h && h.voice) killVoice(h.voice);
      holds.delete(note);
      lit.delete(note);
      paintKey(note);
    });
    bendNorm = 0;
    applyBend();
    paintWheels();
  }

  function paintKey(note) {
    for (let i = 0; i < keyCount; i++) {
      if (keyBase + i !== note) continue;
      const node = keyEls[i];
      if (!node) return;
      if (lit.has(note)) node.classList.add('on');
      else node.classList.remove('on');
    }
  }
  function repaintKeys() {
    for (let i = 0; i < keyCount; i++) {
      const node = keyEls[i];
      if (!node) continue;
      const note = keyBase + i;
      node.classList.toggle('on', lit.has(note));
    }
  }

  /* ---------- looper ---------- */
  function recordEvent(note, vel, on) {
    if (!ctx) return;
    let t = ctx.currentTime - loop.origin;
    if (loop.state === 'dub' && loop.length > 0) t = ((t % loop.length) + loop.length) % loop.length;
    const ev = { id: ++loop.seq, t: Math.max(0, t), note: note, vel: vel, on: on };
    if (loop.state === 'dub') ev.born = Math.floor((ctx.currentTime - loop.origin) / loop.length);
    loop.events.push(ev);
  }
  function closeTake() {
    if (!ctx) return;
    const len = Math.max(0.3, ctx.currentTime - loop.origin);
    loop.length = len;
    const open = new Set();
    loop.events = loop.events.filter(function (ev) { return ev.t <= len + 0.001; });
    loop.events.forEach(function (ev) { if (ev.on) open.add(ev.note); else open.delete(ev.note); });
    open.forEach(function (note) { loop.events.push({ id: ++loop.seq, t: Math.max(0, len - 0.03), note: note, vel: 0, on: false }); });
    loop.events.sort(function (a, b) { return a.t - b.t; });
  }
  function onRecord() {
    ensureAudio();
    if (loop.state === 'rec') { finishAndPlay(); return; }
    if (loop.state === 'play') { loop.state = 'dub'; paintTransport(); paintLCD(); return; }
    if (loop.state === 'dub') { loop.state = 'play'; paintTransport(); paintLCD(); return; }
    stopLoopNotes();
    loop.events = [];
    loop.length = 0;
    loop.played.clear();
    loop.state = 'rec';
    loop.origin = ctx.currentTime;
    loop.loopOn = true;
    paintTransport();
    paintLCD();
  }
  function finishAndPlay() {
    closeTake();
    loop.played.clear();
    loop.state = 'play';
    loop.origin = ctx.currentTime;
    loop.loopOn = true;
    paintTransport();
    paintLCD();
  }
  function onPlay() {
    ensureAudio();
    if (loop.state === 'rec') { finishAndPlay(); return; }
    if (!loop.events.length) { lcd2.textContent = 'Nothing recorded'; return; }
    if (loop.state === 'play' || loop.state === 'dub') {
      stopLoopNotes();
      loop.state = 'idle';
      paintTransport();
      paintLCD();
      return;
    }
    loop.played.clear();
    loop.state = 'play';
    loop.origin = ctx.currentTime;
    paintTransport();
    paintLCD();
  }
  function onStop() {
    stopLoopNotes();
    loop.state = 'idle';
    if (loopFill) loopFill.style.width = '0';
    paintTransport();
    paintLCD();
  }
  function onLoop() {
    if (loop.state === 'rec') { finishAndPlay(); return; }
    loop.loopOn = !loop.loopOn;
    paintTransport();
    paintLCD();
  }
  function onPunch() {
    if (loop.state === 'play') loop.state = 'dub';
    else if (loop.state === 'dub') loop.state = 'play';
    else onRecord();
    paintTransport();
    paintLCD();
  }
  function stopLoopNotes() {
    loop.played.clear();
    Array.from(holds.keys()).forEach(function (note) {
      const h = holds.get(note);
      if (!h) return;
      h.loop = 0;
      if (!h.live) {
        if (h.voice) killVoice(h.voice);
        holds.delete(note);
        lit.delete(note);
        paintKey(note);
      }
    });
  }
  function loopTick() {
    requestAnimationFrame(loopTick);
    if (!audioBuilt) return;
    const moving = loop.state === 'play' || loop.state === 'dub';
    if (moving && loop.length > 0 && loop.events.length) {
      const now = ctx.currentTime;
      const elapsed = now - loop.origin;
      const len = loop.length;
      if (!loop.loopOn && elapsed >= len) { onStop(); }
      else {
        const n0 = Math.floor((elapsed - 0.05) / len);
        const n1 = Math.floor((elapsed + 0.04) / len);
        for (let n = Math.max(0, n0); n <= n1; n++) {
          if (!loop.loopOn && n > 0) break;
          for (let i = 0; i < loop.events.length; i++) {
            const ev = loop.events[i];
            if (ev.born != null && n <= ev.born) continue;
            const tAbs = n * len + ev.t;
            if (tAbs < elapsed - 0.06 || tAbs > elapsed + 0.045) continue;
            const key = n + ':' + (ev.id == null ? i : ev.id);
            if (loop.played.has(key)) continue;
            loop.played.add(key);
            if (ev.on) soundOn(ev.note, ev.vel || 100, 'loop');
            else soundOff(ev.note, 'loop');
          }
        }
        if (loop.played.size > 6000) loop.played.clear();
        if (loopFill) loopFill.style.width = ((elapsed % len) / len * 100) + '%';
      }
    }
    if (loop.metro && (moving || loop.state === 'rec')) metroTick();
  }
  function metroTick() {
    const now = ctx.currentTime;
    const spb = 60 / metroBpm;
    if (!loop.nextClick || loop.nextClick < now - 1) { loop.nextClick = now; loop.beat = 0; }
    while (loop.nextClick < now + 0.08) {
      blip(loop.nextClick, loop.beat % 4 === 0);
      loop.nextClick += spb;
      loop.beat++;
    }
  }
  function blip(time, accent) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'square';
    o.frequency.value = accent ? 1800 : 1200;
    g.gain.setValueAtTime(accent ? 0.05 : 0.03, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.03);
    o.connect(g);
    g.connect(comp);
    o.start(time);
    o.stop(time + 0.04);
  }

  function triggerTransport(id) {
    if (id === 'record') onRecord();
    else if (id === 'play') onPlay();
    else if (id === 'stop') onStop();
    else if (id === 'loop') onLoop();
    else if (id === 'rewind') stepPreset(-1);
    else if (id === 'forward') stepPreset(1);
    else if (id === 'save') onStar();
    else if (id === 'undo') onUndo();
    else if (id === 'punch') onPunch();
    else if (id === 'metro') { loop.metro = !loop.metro; paintTransport(); paintLCD(); }
  }
  function paintTransport() {
    const rec = $('#t-record');
    const play = $('#t-play');
    const stop = $('#t-stop');
    const lp = $('#t-loop');
    const metro = $('#t-metro');
    if (!rec) return;
    rec.classList.toggle('hot', loop.state === 'rec' || loop.state === 'dub');
    play.classList.toggle('on', loop.state === 'play' || loop.state === 'dub');
    lp.classList.toggle('on', loop.loopOn && loop.events.length > 0);
    metro.classList.toggle('on', loop.metro);
    stop.classList.toggle('on', loop.state === 'idle' && loop.events.length > 0);
  }

  /* ---------- presets, learn, storage ---------- */
  function setParam(id, value, opts) {
    if (params[id] == null && id !== 'mod') return;
    value = clamp7(value);
    params[id] = value;
    paintWidget(id);
    if (id === 'mod' || id === 'lfoRate' || id === 'lfoDepth') updateLfo();
    else if (id === 'delay' || id === 'reverb' || id === 'master') updateFx();
    else if (id === 'cutoff' || id === 'resonance' || id === 'filterAmt' || id === 'wave') updateTone();
    if (id === 'mod') paintWheels();
    if (!opts || !opts.quiet) {
      showOnScreen(id);
      saveSoon();
    }
  }
  function paintWidget(id) {
    const p = (id === 'mod' ? params.mod : params[id]) / 127;
    document.querySelectorAll('[data-id="' + id + '"]').forEach(function (node) {
      node.style.setProperty('--p', p);
      const slider = node.matches('[role="slider"]') ? node : node.querySelector('[role="slider"]');
      const dial = node.querySelector('.dial, .hdial, .track, .htrack');
      (dial || slider || node).style.setProperty('--p', p);
      if (slider) slider.setAttribute('aria-valuenow', String(params[id]));
    });
    document.querySelectorAll('[data-ctrl="' + id + '"]').forEach(function (node) {
      node.style.setProperty('--p', p);
      node.setAttribute('aria-valuenow', String(Math.round(params[id])));
    });
  }
  function paintAll() { PARAM_IDS.concat('mod').forEach(paintWidget); paintWheels(); }
  function paintWheels() {
    if (pitchRubber) pitchRubber.style.top = ((1 - (bendNorm + 1) / 2) * 62) + '%';
    if (modRubber) modRubber.style.top = ((1 - params.mod / 127) * 62) + '%';
  }
  function selectPreset(i, opts) {
    presetIndex = (i + PRESETS.length) % PRESETS.length;
    const src = overrides[presetIndex] || PRESETS[presetIndex].p;
    PARAM_IDS.forEach(function (id) { setParam(id, src[id], { quiet: true }); });
    paintPreset();
    paintPads();
    paintLCD();
    if (!opts || !opts.quiet) saveSoon();
  }
  function stepPreset(dir) {
    selectPreset(presetIndex + dir);
    const jog = $('#jog');
    if (jog) {
      const cur = parseFloat(jog.style.getPropertyValue('--jog')) || 0;
      jog.style.setProperty('--jog', (cur + dir * 20) + 'deg');
    }
  }
  function paintPreset() {
    const btn = $('#preset-name');
    if (!btn) return;
    btn.firstChild.nodeValue = PRESETS[presetIndex].name;
    presetMenu.querySelectorAll('button').forEach(function (b, i) {
      b.setAttribute('aria-current', i === presetIndex ? 'true' : 'false');
      const fav = b.querySelector('.fav');
      if (fav) fav.hidden = !favorites[i];
    });
    const star = $('#star-btn');
    if (star) star.classList.toggle('on', !!overrides[presetIndex]);
    const heart = $('#heart-btn');
    if (heart) heart.classList.toggle('on', !!favorites[presetIndex]);
    const sw = $('#scope-wave');
    if (sw) sw.textContent = WAVES[waveIndex(params.wave)].name;
  }
  function paintPads() {
    document.querySelectorAll('.pad').forEach(function (pad) {
      const i = +pad.getAttribute('data-pad');
      pad.classList.toggle('on', i === presetIndex);
      const lab = pad.querySelector('.plab');
      if (!lab) return;
      if (pad.classList.contains('rgb')) {
        pad.style.setProperty('--h', String(PAD_HUES[i] + (padBank === 'b' ? 36 : 0)));
        lab.textContent = shiftHeld ? ML_SHIFT_LABELS[i] : PRESETS[i].short;
        const note = padBank === 'b' ? ML_PAD_B[i] : ML_PAD_A[i];
        pad.title = 'Pad ' + (i + 1) + ' · bank ' + padBank.toUpperCase() + ' · note ' + note + ' · ' + PRESETS[i].name;
      } else {
        lab.textContent = mapSelect ? PAD_HW[i] : PRESETS[i].short;
        pad.title = 'Pad ' + (i + 1) + ' · ' + PAD_HW[i] + ' · ' + PRESETS[i].name;
      }
    });
    const bankA = $('#bank-a');
    const bankB = $('#bank-b');
    if (bankA) bankA.setAttribute('aria-pressed', padBank === 'a' ? 'true' : 'false');
    if (bankB) bankB.setAttribute('aria-pressed', padBank === 'b' ? 'true' : 'false');
  }
  function flashPad(i) {
    const pad = document.querySelector('.pad[data-pad="' + i + '"]');
    if (!pad) return;
    pad.classList.add('hit');
    setTimeout(function () { pad.classList.remove('hit'); }, 120);
  }
  function paintLCD() {
    if (!lcd1) return;
    lcd1.textContent = PRESETS[presetIndex].name;
    if (loop.state === 'rec') lcd2.textContent = 'Recording';
    else if (loop.state === 'dub') lcd2.textContent = 'Overdub ' + loop.length.toFixed(1) + 's';
    else if (loop.state === 'play') lcd2.textContent = (loop.loopOn ? 'Loop ' : 'Play ') + loop.length.toFixed(1) + 's';
    else if (mapSelect) lcd2.textContent = 'Map select';
    else lcd2.textContent = PRESETS[presetIndex].cat + (loop.events.length ? ' · ' + loop.length.toFixed(1) + 's' : '');
  }
  function paintModes() {
    const chordBtn = $('#chord-btn');
    const transBtn = $('#trans-btn');
    if (chordBtn) chordBtn.classList.toggle('on', chord.on || chord.capturing);
    if (transBtn) transBtn.classList.toggle('on', trans.on);
    const holdBtn = $('#hold-btn');
    if (holdBtn) holdBtn.classList.toggle('on', holdOn);
  }
  function toggleMenu(force) {
    const open = force == null ? presetMenu.hasAttribute('hidden') : force;
    if (open) presetMenu.removeAttribute('hidden');
    else presetMenu.setAttribute('hidden', '');
    $('#preset-name').setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  function onStar() {
    overrides[presetIndex] = {};
    PARAM_IDS.forEach(function (id) { overrides[presetIndex][id] = params[id]; });
    paintPreset();
    lcd2.textContent = 'Saved onto preset';
    saveSoon();
  }
  function onHeart() {
    favorites[presetIndex] = !favorites[presetIndex];
    paintPreset();
    saveSoon();
  }
  function onUndo() {
    delete overrides[presetIndex];
    selectPreset(presetIndex, { quiet: true });
    lcd2.textContent = 'Preset restored';
    saveSoon();
  }
  function formatParam(id) {
    const v = params[id];
    if (id === 'wave') return WAVES[waveIndex(v)].name;
    if (id === 'cutoff') {
      const hz = cutoffHz(v);
      return hz >= 1000 ? (hz / 1000).toFixed(2) + ' kHz' : Math.round(hz) + ' Hz';
    }
    if (id === 'resonance') return qOf(v).toFixed(1) + ' Q';
    if (id === 'filterAmt' || id === 'delay' || id === 'reverb' || id === 'master' || id === 'lfoDepth' || id === 'mod') return Math.round(v / 127 * 100) + '%';
    if (id === 'lfoRate') return lfoHz(v).toFixed(2) + ' Hz';
    if (id === 'glide') return glideSec(v) < 0.01 ? 'off' : glideSec(v).toFixed(2) + ' s';
    if (/S$/.test(id)) return Math.round(v / 127 * 100) + '%';
    const sec = envTime(v, 0.004, 3);
    return sec.toFixed(2) + ' s';
  }
  function showBubble(x, y, id) {
    const cc = primaryCC(id);
    const label = (PARAMS.find(function (p) { return p.id === id; }) || { label: id }).label;
    bubble.hidden = false;
    bubble.textContent = label + (cc == null ? '' : ' · CC ' + cc) + ' · ' + formatParam(id);
    bubble.style.left = x + 'px';
    bubble.style.top = y + 'px';
  }

  function arm(id) {
    learn.target = id;
    document.querySelectorAll('.armed').forEach(function (n) { n.classList.remove('armed'); });
    document.querySelectorAll('[data-id="' + id + '"]').forEach(function (n) { n.classList.add('armed'); });
    const label = controlLabel(id);
    banner.hidden = false;
    banner.textContent = 'Listening for ' + label + '. Move it on the keyboard, or click another control.';
  }
  function controlLabel(id) {
    const p = PARAMS.find(function (x) { return x.id === id; });
    if (p) return p.label;
    if (id.indexOf('pad') === 0) return 'Pad ' + (Number(id.slice(3)) + 1);
    if (id === 'mod') return 'Mod wheel';
    if (id === 'pitch') return 'Pitch wheel';
    if (id === 'jog') return 'Preset wheel';
    return id.charAt(0).toUpperCase() + id.slice(1);
  }
  function setLearn(on) {
    learn.on = on;
    learn.target = null;
    document.body.classList.toggle('learning', on);
    $('#learn-btn').setAttribute('aria-pressed', on ? 'true' : 'false');
    $('#learn-btn').classList.toggle('on', on);
    document.querySelectorAll('.armed').forEach(function (n) { n.classList.remove('armed'); });
    banner.hidden = !on;
    if (on) banner.textContent = 'MIDI Learn: click a knob, fader, pad, wheel, or transport button, then move that control on the keyboard.';
  }
  function sameBind(a, b) {
    if (!a || !b || a.type !== b.type) return false;
    if (a.type === 'cc') return a.cc === b.cc;
    if (a.type === 'note') return a.note === b.note && (a.channel == null || b.channel == null || a.channel === b.channel);
    return a.type === 'bend';
  }
  function learnBind(msg) {
    const id = learn.target;
    if (!id) return;
    Object.keys(bindings).forEach(function (k) {
      bindings[k] = (bindings[k] || []).filter(function (b) { return !sameBind(b, msg); });
    });
    bindings[id] = [msg];
    if (id !== 'mod' && !(bindings.mod || []).some(function (b) { return b.type === 'cc' && b.cc === 1; })) {
      bindings.mod = (bindings.mod || []).concat([{ type: 'cc', cc: 1 }]);
    }
    if (id !== 'pitch' && !(bindings.pitch || []).some(function (b) { return b.type === 'bend'; })) {
      bindings.pitch = (bindings.pitch || []).concat([{ type: 'bend' }]);
    }
    rebuildLookups();
    const what = msg.type === 'cc' ? 'CC ' + msg.cc : msg.type === 'note' ? 'note ' + msg.note : 'pitch bend';
    banner.textContent = controlLabel(id) + ' now follows ' + what + '. Click another control, or press Learn to finish.';
    learn.target = null;
    document.querySelectorAll('.armed').forEach(function (n) { n.classList.remove('armed'); });
    saveSoon();
  }

  let saveTimer = 0;
  function saveSoon() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, 280);
  }
  function saveNow() {
    try {
      const snap = { v: 1, preset: presetIndex, params: {}, overrides: overrides, favorites: favorites, bindings: bindings, keyBase: keyBase, trans: { on: trans.on, value: trans.value, memory: trans.memory }, chord: chord.intervals, loopOn: loop.loopOn, model: modelId, modelManual: modelManual, padBank: padBank };
      PARAM_IDS.concat('mod').forEach(function (id) { snap.params[id] = params[id]; });
      if (loop.events.length && loop.events.length < 900) {
        snap.loop = { events: loop.events, length: loop.length };
      }
      localStorage.setItem(STORE, JSON.stringify(snap));
    } catch (err) { /* private mode */ }
  }
  function loadStore() {
    try {
      const raw = localStorage.getItem(STORE);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (!data || data.v !== 1) return;
      if (data.model && MODELS[data.model]) modelId = data.model;
      if (data.modelManual) modelManual = true;
      if (data.padBank === 'b') padBank = 'b';
      if (data.bindings) {
        bindings = data.bindings;
        for (let i = 0; i < 8; i++) {
          const list = bindings['pad' + i] || (bindings['pad' + i] = []);
          const hasA = list.some(function (b) { return b.type === 'note' && b.note === ML_PAD_A[i]; });
          const hasB = list.some(function (b) { return b.type === 'note' && b.note === ML_PAD_B[i]; });
          if (hasA && !hasB) list.push({ type: 'note', note: ML_PAD_B[i], channel: 9 });
        }
      }
      if (data.overrides) overrides = data.overrides;
      if (data.favorites) favorites = data.favorites;
      if (data.params) Object.keys(data.params).forEach(function (id) { if (params[id] != null || id === 'mod') params[id] = data.params[id]; });
      if (typeof data.preset === 'number') presetIndex = data.preset;
      if (typeof data.keyBase === 'number' && octaveList().indexOf(data.keyBase) >= 0) keyBase = data.keyBase;
      else if (data.model && MODELS[data.model]) keyBase = currentModel().home;
      if (data.trans) { trans.on = !!data.trans.on; trans.value = data.trans.value || 0; trans.memory = data.trans.memory || 0; }
      if (data.chord && data.chord.length) chord.intervals = data.chord;
      if (typeof data.loopOn === 'boolean') loop.loopOn = data.loopOn;
      if (data.loop && data.loop.events) { loop.events = data.loop.events; loop.length = data.loop.length || 0; }
    } catch (err) { /* ignore broken storage */ }
  }
  function resetAll() {
    try { localStorage.removeItem(STORE); } catch (err) { /* ignore */ }
    bindings = defaultBindings();
    overrides = {};
    favorites = {};
    keyBase = currentModel().home;
    holdOn = false;
    metroBpm = 96;
    taps.length = 0;
    setPedal(false);
    trans = { on: false, value: 0, capturing: false, memory: 0 };
    chord = { on: false, capturing: false, notes: [], intervals: [0, 4, 7] };
    loop.events = [];
    loop.length = 0;
    loop.state = 'idle';
    loop.loopOn = true;
    presetIndex = 0;
    Object.keys(rel).forEach(function (k) { delete rel[k]; });
    selectPreset(0, { quiet: true });
    params.mod = 0;
    bendNorm = 0;
    applyBend();
    rebuildLookups();
    paintAll();
    paintOctave();
    paintModes();
    paintTransport();
    paintLCD();
    setLearn(false);
    banner.hidden = false;
    banner.textContent = 'Back to the factory mapping and the Warm Pad preset.';
    setTimeout(function () { if (!learn.on) banner.hidden = true; }, 2200);
    saveNow();
  }

  /* ---------- MIDI ---------- */
  function isDawPort(name) { return /daw|mcu|hui|mackie|midiin\s*2|midiin2|port\s*2/i.test(name || ''); }
  function logMidi(text, sys) {
    const log = $('#monitor-log');
    if (!log) return;
    const row = document.createElement('div');
    if (sys) row.className = 'sys';
    const t = new Date();
    const stamp = [t.getHours(), t.getMinutes(), t.getSeconds()].map(function (n) { return String(n).padStart(2, '0'); }).join(':');
    row.textContent = stamp + '  ' + text;
    log.append(row);
    while (log.childNodes.length > 80) log.removeChild(log.firstChild);
    log.scrollTop = log.scrollHeight;
  }
  function decodeCCValue(cc, raw, fallback) {
    let st = rel[cc];
    if (!st) st = rel[cc] = { mode: 'unk', samples: [], pos: null };
    st.samples.push(raw);
    if (st.samples.length > 8) st.samples.shift();
    // Endless encoders in Arturia relative modes send only tiny tick codes.
    // Anything else is an absolute position (the factory User template).
    const tick2 = function (v) { return (v >= 1 && v <= 3) || (v >= 125 && v <= 127); };
    const tick1 = function (v) { return v === 63 || v === 65 || v === 61 || v === 67; };
    const tick3 = function (v) { return (v >= 13 && v <= 15) || (v >= 17 && v <= 19); };
    const tick = function (v) { return tick2(v) || tick1(v) || tick3(v); };
    if (st.mode === 'unk') {
      const s = st.samples;
      if (!tick(raw)) st.mode = 'abs';
      else if (s.length >= 3 && s.every(tick2) && !steady(s)) st.mode = 'rel2';
      else if (s.length >= 3 && s.every(tick1) && !steady(s)) st.mode = 'rel1';
      else if (s.length >= 3 && s.every(tick3) && !steady(s)) st.mode = 'rel3';
      else if (s.length >= 4) st.mode = 'abs';
    }
    if (st.mode === 'rel1' || st.mode === 'rel2' || st.mode === 'rel3') {
      if (st.pos == null) st.pos = fallback;
      let d = 0;
      if (st.mode === 'rel2') d = raw <= 3 ? raw : raw - 128;
      else if (st.mode === 'rel1') d = raw - 64;
      else d = raw - 16;
      if (!d) return st.pos;
      st.pos = clamp7(st.pos + d);
      return st.pos;
    }
    if (st.mode === 'unk') return null;
    st.pos = raw;
    return raw;
  }
  function steady(s) {
    if (s.length < 3) return false;
    let up = 0, down = 0;
    for (let i = 1; i < s.length; i++) {
      if (s[i] > s[i - 1]) up++;
      else if (s[i] < s[i - 1]) down++;
    }
    return (up > 0 && down === 0) || (down > 0 && up === 0);
  }
  function onMIDI(e, port) {
    const d = e.data;
    if (!d || !d.length) return;
    const st = d[0] & 0xf0;
    const ch = d[0] & 0x0f;
    const daw = isDawPort(port && port.name);
    if (d[0] === 0xF0) { handleSysex(d); logMidi(portName(port) + '  sysex ' + d.length + ' bytes'); return; }
    if (learn.on && learn.target && tryLearn(st, ch, d)) {
      logMidi(describe(st, ch, d, port), true);
      return;
    }
    if (st === 0x90 || st === 0x80) {
      const note = d[1];
      const vel = st === 0x80 ? 0 : d[2];
      logMidi(portName(port) + '  ch ' + (ch + 1) + '  note ' + note + '  ' + vel);
      if (!vel) handleNoteOff(note, ch, port);
      else handleNoteOn(note, vel, ch, port);
      return;
    }
    if (st === 0xB0) { logMidi(portName(port) + '  ch ' + (ch + 1) + '  CC ' + d[1] + '  ' + d[2]); handleCC(d[1], d[2], ch, daw); return; }
    if (st === 0xE0) { logMidi(portName(port) + '  ch ' + (ch + 1) + '  bend ' + ((d[2] << 7) | d[1])); handleBend(d[1], d[2], ch, daw); return; }
    if (st === 0xC0) { logMidi(portName(port) + '  ch ' + (ch + 1) + '  program ' + d[1]); if (d[1] < PRESETS.length) selectPreset(d[1]); return; }
  }
  function portName(port) { return (port && port.name) || 'MIDI'; }
  function describe(st, ch, d, port) {
    if (st === 0xB0) return portName(port) + '  learned CC ' + d[1];
    if (st === 0x90) return portName(port) + '  learned note ' + d[1];
    if (st === 0xE0) return portName(port) + '  learned pitch bend';
    return portName(port) + '  midi';
  }
  function tryLearn(st, ch, d) {
    const id = learn.target;
    if ((st === 0xB0) && d[1] < 120) {
      if (id === 'pitch') return false;
      learnBind({ type: 'cc', cc: d[1] });
      handleCC(d[1], d[2], ch, false);
      return true;
    }
    if (st === 0x90 && d[2] > 0 && (id.indexOf('pad') === 0 || TRANSPORT_IDS[id])) {
      learnBind({ type: 'note', note: d[1], channel: id.indexOf('pad') === 0 ? ch : null });
      return true;
    }
    if (st === 0xE0 && id === 'pitch') { learnBind({ type: 'bend' }); return true; }
    return false;
  }
  function handleNoteOn(note, vel, ch, port) {
    const pad = noteMap.get(ch + ':' + note);
    if (pad && pad.indexOf('pad') === 0) {
      flashPad(+pad.slice(3));
      selectPreset(+pad.slice(3));
      return;
    }
    const any = noteMap.get('*:' + note);
    if (any && TRANSPORT_IDS[any] && (isDawPort(port && port.name) || singlePort)) {
      triggerTransport(any);
      flashBtn($('#t-' + any));
      return;
    }
    const now = performance.now();
    const prev = recentNotes.get(note) || 0;
    if (now - prev < 10) return;
    recentNotes.set(note, now);
    soundOn(note, vel, 'live');
  }
  function handleNoteOff(note, ch, port) {
    const pad = noteMap.get(ch + ':' + note);
    if (pad && pad.indexOf('pad') === 0) return;
    const any = noteMap.get('*:' + note);
    if (any && TRANSPORT_IDS[any] && (isDawPort(port && port.name) || singlePort)) return;
    soundOff(note, 'live');
  }
  function handleCC(cc, value, ch, daw) {
    if (daw && (cc === 12 || cc === 15)) { huiZone = value; return; }
    if (daw && (cc === 44 || cc === 47) && huiZone >= 0) {
      const sw = value & 0x0f;
      const pressed = (value & 0x40) !== 0;
      if (!pressed) return;
      const map = { '14:1': 'rewind', '14:2': 'forward', '14:3': 'stop', '14:4': 'play', '14:5': 'record', '15:3': 'loop' };
      const id = map[huiZone + ':' + sw];
      if (id) { triggerTransport(id); flashBtn($('#t-' + id)); }
      return;
    }
    if (cc === 64) { setPedal(value >= 64); return; }
    if (cc === 123 || cc === 120) { panic(); return; }
    if (cc === 121) { bendNorm = 0; applyBend(); paintWheels(); return; }
    if (daw && currentModel().family === 'keylab' && cc >= 16 && cc <= 23) {
      let delta = 0;
      if (value >= 1 && value <= 15) delta = value;
      else if (value >= 65 && value <= 79) delta = -(value - 64);
      const knob = KNOBS[cc - 16];
      if (delta && knob) setParam(knob.id, params[knob.id] + delta);
      return;
    }
    if (cc === ML_SHIFT_CC && modelId === 'ml3' && ccMap.get(cc) == null) {
      setShift(value > 0);
      return;
    }
    if (cc === 1) setParam('mod', value);
    const id = ccTarget(cc);
    if (!id || id === 'mod') return;
    if (id === 'jog') {
      const next = decodeCCValue(cc, value, jogPos);
      if (next == null) return;
      const d = next - jogPos;
      jogPos = next;
      if (d > 0) stepPreset(1);
      else if (d < 0) stepPreset(-1);
      return;
    }
    if (TRANSPORT_IDS[id]) { if (value > 0) { triggerTransport(id); flashBtn($('#t-' + id)); } return; }
    if (id.indexOf('pad') === 0) { if (value > 0) { flashPad(+id.slice(3)); selectPreset(+id.slice(3)); } return; }
    const cur = params[id] == null ? 0 : params[id];
    const abs = decodeCCValue(cc, value, cur);
    if (abs == null) return;
    setParam(id, abs);
  }
  function handleBend(l, m, ch, daw) {
    const v14 = (m << 7) | l;
    if (daw && ch >= 0 && ch <= 8) {
      const id = ch === 8 ? 'master' : FADERS[ch].id;
      setParam(id, Math.round((v14 / 16383) * 127));
      return;
    }
    bendNorm = clamp((v14 - 8192) / 8192, -1, 1);
    if (v14 === 8192 || v14 === 8191) bendNorm = 0;
    applyBend();
    paintWheels();
  }
  function handleSysex(d) {
    if (d.length >= 5 && d[1] === 0x7F && d[3] === 0x06) {
      const map = { 1: 'stop', 2: 'play', 3: 'play', 4: 'forward', 5: 'rewind', 6: 'record', 7: 'stop', 9: 'stop' };
      if (map[d[4]]) triggerTransport(map[d[4]]);
    }
  }

  function setStatus(kind, text) {
    const pill = $('#midi-pill');
    pill.classList.remove('on', 'wait', 'bad');
    pill.classList.add(kind);
    $('#midi-label').textContent = text;
  }
  function bindPorts() {
    if (!access) return;
    const inputs = Array.from(access.inputs.values());
    const named = inputs.filter(function (p) { return /keylab|arturia|minilab/i.test(p.name || ''); });
    const use = named.length ? named : inputs;
    singlePort = use.length === 1;
    inputs.forEach(function (input) {
      input.onmidimessage = use.indexOf(input) >= 0 ? function (e) { onMIDI(e, input); } : null;
    });
    const names = use.map(function (p) { return p.name; });
    $('#monitor-ports').textContent = names.length ? names.join(' · ') : 'No inputs';
    if (!navigator.requestMIDIAccess) return;
    if (!use.length) setStatus('wait', 'MIDI on · plug in a keyboard');
    else {
      const main = use.find(function (p) { return !isDawPort(p.name); }) || use[0];
      let label = (main.name || 'MIDI').replace(/\s+/g, ' ').trim();
      if (/minilab\s*3/i.test(label)) label = 'Arturia MiniLab 3';
      else if (!/arturia/i.test(label) && /keylab/i.test(label)) label = 'Arturia ' + label;
      setStatus('on', named.length ? 'MIDI Connected: ' + label : 'MIDI: ' + label);
      logMidi('Listening on ' + names.join(', '), true);
    }
    const detected = detectConnectedModel();
    if (detected) setModel(detected, 'auto');
  }
  function detectConnectedModel() {
    if (!access) return null;
    const inputs = Array.from(access.inputs.values());
    const ordered = inputs.filter(function (p) { return !isDawPort(p.name); }).concat(
      inputs.filter(function (p) { return isDawPort(p.name); })
    );
    for (let i = 0; i < ordered.length; i++) {
      const id = modelFromName(ordered[i].name);
      if (id) return id;
    }
    return null;
  }
  function requestMidi() {
    if (!navigator.requestMIDIAccess) {
      setStatus('bad', 'Web MIDI needs Chrome, Edge, or Firefox');
      logMidi('This browser has no Web MIDI. Safari will not connect. Play with the mouse or the computer keyboard.', true);
      banner.hidden = false;
      banner.textContent = 'This browser cannot see MIDI devices. Chrome, Edge, and Firefox can. The keys on screen and the computer keyboard still play.';
      return;
    }
    navigator.requestMIDIAccess({ sysex: false }).then(function (a) {
      access = a;
      access.onstatechange = function () { bindPorts(); };
      bindPorts();
    }).catch(function () {
      setStatus('wait', 'Click to connect MIDI');
      logMidi('MIDI access did not start. Click the status pill and allow MIDI for this page.', true);
    });
  }

  /* ---------- scope ---------- */
  function drawScope() {
    requestAnimationFrame(drawScope);
    if (!scopeCanvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const rect = scopeCanvas.getBoundingClientRect();
    const w = Math.max(2, Math.floor(rect.width * dpr));
    const h = Math.max(2, Math.floor(rect.height * dpr));
    if (scopeCanvas.width !== w || scopeCanvas.height !== h) {
      scopeCanvas.width = w;
      scopeCanvas.height = h;
    }
    const g = scopeCanvas.getContext('2d');
    g.clearRect(0, 0, w, h);
    g.strokeStyle = 'rgba(45,226,200,0.14)';
    g.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      g.beginPath();
      g.moveTo(0, h * i / 4);
      g.lineTo(w, h * i / 4);
      g.stroke();
    }
    g.beginPath();
    g.strokeStyle = '#2de2c8';
    g.lineWidth = Math.max(1.5, dpr);
    g.shadowColor = 'rgba(45,226,200,0.85)';
    g.shadowBlur = 8 * dpr;
    let live = false;
    if (analyser && scopeBuf && ctx && ctx.state === 'running') {
      analyser.getByteTimeDomainData(scopeBuf);
      let energy = 0;
      for (let i = 0; i < scopeBuf.length; i += 8) energy += Math.abs(scopeBuf[i] - 128);
      if (energy > 28) {
        live = true;
        const step = scopeBuf.length / w;
        for (let x = 0; x < w; x++) {
          const v = scopeBuf[Math.floor(x * step)] / 128 - 1;
          const y = h / 2 + v * h * 0.42;
          if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
        }
      }
    }
    if (!live) {
      const type = WAVES[waveIndex(params.wave)].type;
      const warm = waveIndex(params.wave) === 4;
      for (let x = 0; x < w; x++) {
        const p = x / w;
        const y = h / 2 - idealWave(type, p, warm) * h * 0.34;
        if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
    }
    g.stroke();
  }
  function idealWave(type, p, warm) {
    const a = p * Math.PI * 2;
    if (type === 'sine') return Math.sin(a);
    if (type === 'triangle') return (2 / Math.PI) * Math.asin(Math.sin(a));
    if (type === 'square') return Math.sin(a) >= 0 ? 0.85 : -0.85;
    const saw = 2 * (p - Math.floor(p + 0.5));
    if (warm) return Math.sin(a) * 0.62 + Math.sin(a * 2 + 0.4) * 0.28 + Math.sin(a * 3) * 0.1;
    return saw * 0.85;
  }

  /* ---------- keyboard ---------- */
  function releaseComputerKeys() {
    Array.from(keysDown).forEach(function (k) {
      const index = KEYMAP[k];
      if (index != null) releaseIndex(index);
      keysDown.delete(k);
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    if (!$('#help').hidden && e.key === 'Escape') { $('#help').hidden = true; return; }
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k === 'z' || k === 'x') {
      if (e.target && e.target.closest && e.target.closest('input, textarea')) return;
      e.preventDefault();
      shiftOctave(k === 'x' ? 1 : -1);
      return;
    }
    if (KEYMAP[k] != null) {
      if (e.target && e.target.closest && e.target.closest('input, textarea')) return;
      e.preventDefault();
      if (keysDown.has(k)) return;
      keysDown.add(k);
      ensureAudio();
      pressIndex(KEYMAP[k], e.shiftKey ? 64 : 106);
      return;
    }
    if (e.key === ' ' && !(e.target && e.target.closest && e.target.closest('button, a, input'))) {
      e.preventDefault();
      ensureAudio();
      setPedal(true);
    }
    if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !(e.target && e.target.getAttribute && e.target.getAttribute('role') === 'slider')) {
      e.preventDefault();
      stepPreset(e.key === 'ArrowRight' ? 1 : -1);
    }
  });
  document.addEventListener('keyup', function (e) {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (KEYMAP[k] != null && keysDown.has(k)) {
      keysDown.delete(k);
      releaseIndex(KEYMAP[k]);
    }
    if (e.key === ' ' && !holdOn) setPedal(false);
  });
  window.addEventListener('blur', function () {
    releaseComputerKeys();
    holdOn = false;
    setShift(false);
    setPedal(false);
    const holdBtn = $('#hold-btn');
    if (holdBtn) holdBtn.classList.remove('on');
  });

  document.addEventListener('pointerdown', function (e) {
    ensureAudio();
    if (presetMenu && !presetMenu.hidden && !e.target.closest('#preset-menu') && !e.target.closest('#preset-name')) toggleMenu(false);
  });

  $('#learn-btn').addEventListener('click', function () { setLearn(!learn.on); });
  $('#help-btn').addEventListener('click', function () { $('#help').hidden = false; });
  $('#help-close').addEventListener('click', function () { $('#help').hidden = true; });
  $('#help').addEventListener('click', function (e) { if (e.target.id === 'help') $('#help').hidden = true; });
  let resetArm = 0;
  $('#reset-btn').addEventListener('click', function () {
    const btn = $('#reset-btn');
    if (!resetArm) {
      resetArm = 1;
      btn.textContent = 'Reset all?';
      setTimeout(function () { resetArm = 0; btn.textContent = 'Reset'; }, 2500);
      return;
    }
    resetArm = 0;
    btn.textContent = 'Reset';
    resetAll();
  });
  $('#monitor-btn').addEventListener('click', function () {
    const mon = $('#monitor');
    const open = mon.hidden;
    mon.hidden = !open;
    $('#monitor-btn').setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  $('#monitor-clear').addEventListener('click', function () { $('#monitor-log').textContent = ''; });
  $('#midi-pill').addEventListener('click', requestMidi);
  $('#full-btn').addEventListener('click', function () {
    const root = document.documentElement;
    if (!document.fullscreenElement && !document.webkitFullscreenElement) {
      (root.requestFullscreen || root.webkitRequestFullscreen).call(root);
    } else {
      (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    }
  });

  loadStore();
  indexFactory();
  buildPanel();
  wireSelector();
  mountHardware();
  updateTone();
  if (!window.ResizeObserver) window.addEventListener('resize', layoutBlacks);
  logMidi('MIDI monitor ready. Notes, CCs, pitch bend, and Mackie transport show up here.', true);
  logMidi('Keyboard on screen: ' + currentModel().name, true);
  requestMidi();
  drawScope();

  window.KeyLab = {
    get params() { return Object.assign({}, params); },
    get preset() { return presetIndex; },
    get loopState() { return loop.state; },
    get model() { return modelId; },
    matchModel: function (name) { return modelFromName(name); },
    setParam: setParam,
    selectPreset: selectPreset,
    midi: function (bytes, name) { onMIDI({ data: Uint8Array.from(bytes) }, { name: name || 'KeyLab Essential 49' }); },
    noteOn: function (n, v) { soundOn(n, v || 100, 'live'); },
    noteOff: function (n) { soundOff(n, 'live'); }
  };
})();
