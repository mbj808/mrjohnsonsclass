/* Beat Studio sound engine.

   Instrument voices, presets, and envelope math are copied from
   KeyLab Synth Lab (keylab/keylab.js) so this page sounds the same
   even if that page changes. Drum hits are synthesized here, so there
   are no samples to license. Nothing is loaded from a network or from
   another folder at runtime.
*/
(function (global) {
  'use strict';

  var WAVES = [
    { name: 'Sine', type: 'sine', mix: 0 },
    { name: 'Triangle', type: 'triangle', mix: 0.18 },
    { name: 'Saw', type: 'sawtooth', mix: 0.28 },
    { name: 'Square', type: 'square', mix: 0.16 },
    { name: 'Warm', type: 'sawtooth', mix: 0.48 }
  ];

  var PRESETS = [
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

  var DRUMS = [
    { id: 'kick', label: 'Kick' },
    { id: 'snare', label: 'Snare' },
    { id: 'hat', label: 'Hi-hat' },
    { id: 'openhat', label: 'Open hat' },
    { id: 'clap', label: 'Clap' },
    { id: 'tom', label: 'Tom' },
    { id: 'rim', label: 'Rim' },
    { id: 'cymbal', label: 'Cymbal' }
  ];

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function expMap(v, min, max) {
    var t = clamp(v, 0, 127) / 127;
    return min * Math.pow(max / min, t);
  }
  function waveIndex(v) { return Math.min(WAVES.length - 1, Math.floor((clamp(v, 0, 127) / 128) * WAVES.length)); }
  function cutoffHz(v) { return expMap(v, 70, 14000); }
  function qOf(v) { return 0.45 + (v / 127) * 11.5; }
  function envTime(v, min, max) { return v <= 1 ? min : expMap(v, min, max); }
  function lfoHz(v) { return expMap(Math.max(1, v), 0.08, 12); }
  function glideSec(v) { return v <= 1 ? 0 : (v / 127) * 0.45; }
  function detuneCents(v) {
    var w = waveIndex(v);
    var frac = (v % 26) / 25;
    return [0, 6, 8, 5, 16][w] + frac * 5;
  }
  function filterEnvHz(amount, vel) {
    var touch = 0.7 + 0.3 * (vel / 127);
    return (amount / 127) * 5200 * touch;
  }
  function midiFreq(note) { return 440 * Math.pow(2, (note - 69) / 12); }
  function isOffline(ctx) {
    return typeof OfflineAudioContext !== 'undefined' && ctx instanceof OfflineAudioContext;
  }
  function presetByName(name) {
    for (var i = 0; i < PRESETS.length; i++) {
      if (PRESETS[i].name === name) return PRESETS[i];
    }
    return PRESETS[4];
  }

  function makeImpulse(ctx) {
    var rate = ctx.sampleRate;
    var len = Math.floor(rate * 2.3);
    var buf = ctx.createBuffer(2, len, rate);
    var c, data, i, t;
    for (c = 0; c < 2; c++) {
      data = buf.getChannelData(c);
      for (i = 0; i < len; i++) {
        t = i / len;
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 2.7) * (c ? 0.9 : 1);
      }
    }
    return buf;
  }

  function makeNoise(ctx) {
    var len = Math.floor(ctx.sampleRate * 2);
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buf.getChannelData(0);
    var i;
    for (i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  function createMix(ctx, destination) {
    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -12;
    comp.knee.value = 10;
    comp.ratio.value = 3.2;
    comp.attack.value = 0.004;
    comp.release.value = 0.18;
    var master = ctx.createGain();
    master.gain.value = 0.82;
    var reverb = ctx.createConvolver();
    reverb.buffer = makeImpulse(ctx);
    var reverbIn = ctx.createGain();
    reverbIn.gain.value = 1;
    reverbIn.connect(reverb);
    reverb.connect(comp);
    comp.connect(master);
    master.connect(destination || ctx.destination);

    var noise = makeNoise(ctx);
    var instruments = [];
    var kits = [];
    var extras = [];

    function trackExtra(nodes, stopAt) {
      extras.push({ nodes: nodes, stopAt: stopAt });
      if (extras.length > 80) extras.splice(0, extras.length - 40);
    }

    function envGain(peak, attack, decay, when) {
      var g = ctx.createGain();
      var a = Math.max(0.001, attack);
      var d = Math.max(0.01, decay);
      g.gain.setValueAtTime(0.0001, when);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak), when + a);
      g.gain.exponentialRampToValueAtTime(0.0001, when + a + d);
      return g;
    }

    function noiseBurst(when, dur, peak, type, freq, q) {
      var src = ctx.createBufferSource();
      src.buffer = noise;
      var filter = ctx.createBiquadFilter();
      filter.type = type;
      filter.frequency.setValueAtTime(freq, when);
      filter.Q.setValueAtTime(q, when);
      var g = envGain(peak, 0.002, dur, when);
      src.connect(filter);
      filter.connect(g);
      src.start(when);
      src.stop(when + dur + 0.05);
      trackExtra([src, filter, g], when + dur + 0.06);
      return g;
    }

    function tone(when, type, fromHz, toHz, peak, attack, decay) {
      var osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(30, fromHz), when);
      if (toHz && Math.abs(toHz - fromHz) > 1) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, toHz), when + Math.max(0.02, decay * 0.55));
      }
      var g = envGain(peak, attack, decay, when);
      osc.connect(g);
      osc.start(when);
      osc.stop(when + attack + decay + 0.05);
      trackExtra([osc, g], when + attack + decay + 0.06);
      return g;
    }

    function click(time, accent) {
      var when = Math.max(ctx.currentTime, time || ctx.currentTime);
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(accent ? 1480 : 1040, when);
      g.gain.setValueAtTime(accent ? 0.09 : 0.055, when);
      g.gain.exponentialRampToValueAtTime(0.0001, when + 0.045);
      osc.connect(g);
      g.connect(comp);
      osc.start(when);
      osc.stop(when + 0.06);
      trackExtra([osc, g], when + 0.07);
    }

    function createInstrument() {
      var params = {};
      var keys = Object.keys(PRESETS[4].p);
      keys.forEach(function (id) { params[id] = PRESETS[4].p[id]; });
      params.mod = 0;

      var voiceBus = ctx.createGain();
      voiceBus.gain.value = 1;
      var pre = ctx.createGain();
      pre.gain.value = 0.7;
      var fader = ctx.createGain();
      fader.gain.value = 0.8;

      var delay = ctx.createDelay(1.2);
      delay.delayTime.value = 0.28;
      var delayFb = ctx.createGain();
      delayFb.gain.value = 0.2;
      var delayTone = ctx.createBiquadFilter();
      delayTone.type = 'lowpass';
      delayTone.frequency.value = 3200;
      var delaySend = ctx.createGain();
      delaySend.gain.value = 0;
      var reverbSend = ctx.createGain();
      reverbSend.gain.value = 0;

      voiceBus.connect(pre);
      pre.connect(fader);
      pre.connect(delaySend);
      delaySend.connect(delay);
      delay.connect(delayTone);
      delayTone.connect(delayFb);
      delayFb.connect(delay);
      delayTone.connect(fader);
      fader.connect(comp);
      fader.connect(reverbSend);
      reverbSend.connect(reverbIn);

      var pitchNode = ctx.createConstantSource();
      pitchNode.offset.value = 0;
      pitchNode.start();
      var lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 3;
      var lfoPitch = ctx.createGain();
      lfoPitch.gain.value = 0;
      var lfoFilter = ctx.createGain();
      lfoFilter.gain.value = 0;
      lfo.connect(lfoPitch);
      lfo.connect(lfoFilter);
      lfo.start();

      var stacks = { live: new Map(), seq: new Map() };
      var lastFreq = 0;
      var voiceCount = 0;

      function atNow(param, value) {
        var now = ctx.currentTime;
        try { param.cancelScheduledValues(now); } catch (err) { /* none */ }
        param.setValueAtTime(value, now);
      }

      function smooth(param, value, seconds) {
        var now = ctx.currentTime;
        if (isOffline(ctx)) atNow(param, value);
        else param.setTargetAtTime(value, now, seconds || 0.03);
      }

      function updateLfo() {
        var now = ctx.currentTime;
        var depth = params.lfoDepth / 127;
        var mod = (params.mod || 0) / 127;
        if (isOffline(ctx)) {
          atNow(lfo.frequency, lfoHz(params.lfoRate));
          atNow(lfoPitch.gain, depth * 28 + mod * 75);
          atNow(lfoFilter.gain, depth * 980);
        } else {
          lfo.frequency.setTargetAtTime(lfoHz(params.lfoRate), now, 0.04);
          lfoPitch.gain.setTargetAtTime(depth * 28 + mod * 75, now, 0.03);
          lfoFilter.gain.setTargetAtTime(depth * 980, now, 0.03);
        }
      }

      function updateFx() {
        var d = params.delay / 127;
        var r = params.reverb / 127;
        var level = Math.pow(params.master / 127, 1.4) * 0.9;
        smooth(delaySend.gain, d * 0.42, 0.03);
        smooth(delayFb.gain, Math.min(0.55, d * 0.5), 0.04);
        smooth(delay.delayTime, 0.16 + d * 0.32, 0.05);
        smooth(reverbSend.gain, r * 0.62, 0.04);
        smooth(pre.gain, level, 0.02);
      }

      function disconnectLater(nodes, when) {
        if (isOffline(ctx)) return;
        var wait = Math.max(40, (when - ctx.currentTime) * 1000 + 30);
        setTimeout(function () {
          nodes.forEach(function (n) {
            try { n.disconnect(); } catch (err) { /* already gone */ }
          });
        }, wait);
      }

      function startVoice(note, vel, t) {
        var freq = midiFreq(note);
        var wave = WAVES[waveIndex(params.wave)];
        var osc = ctx.createOscillator();
        var osc2 = ctx.createOscillator();
        var osc2Gain = ctx.createGain();
        var filter = ctx.createBiquadFilter();
        var amp = ctx.createGain();
        var env = ctx.createConstantSource();
        var envAmt = ctx.createGain();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(cutoffHz(params.cutoff), t);
        filter.Q.setValueAtTime(qOf(params.resonance), t);
        osc.type = wave.type;
        osc2.type = wave.type === 'sine' ? 'triangle' : wave.type;
        var from = Math.max(30, lastFreq || freq);
        var glide = glideSec(params.glide);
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
        var fa = envTime(params.filA, 0.004, 2.8);
        var fd = envTime(params.filD, 0.03, 3);
        var fs = Math.max(0.0001, params.filS / 127);
        env.offset.setValueAtTime(0.0001, t);
        env.offset.linearRampToValueAtTime(1, t + Math.max(0.005, fa));
        var filDecayEnd = t + Math.max(0.005, fa) + Math.max(0.02, fd);
        env.offset.linearRampToValueAtTime(fs, filDecayEnd);
        var peak = Math.pow(vel / 127, 1.25) * 0.2;
        var aa = envTime(params.ampA, 0.004, 3);
        var ad = envTime(params.ampD, 0.03, 3.2);
        var sustainGain = Math.max(0.0001, (params.ampS / 127) * peak);
        var attackEnd = t + Math.max(0.005, aa);
        var decayEnd = attackEnd + Math.max(0.02, ad);
        amp.gain.setValueAtTime(0.0001, t);
        amp.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak), attackEnd);
        if (Math.abs(sustainGain - peak) < 0.00005) amp.gain.setValueAtTime(sustainGain, decayEnd);
        else amp.gain.exponentialRampToValueAtTime(sustainGain, decayEnd);
        osc.connect(filter);
        osc2.connect(osc2Gain);
        osc2Gain.connect(filter);
        filter.connect(amp);
        amp.connect(voiceBus);
        osc.start(t);
        osc2.start(t);
        env.start(t);
        voiceCount++;
        return {
          pitch: note,
          start: t,
          attackEnd: attackEnd,
          decayEnd: decayEnd,
          filDecayEnd: filDecayEnd,
          peak: peak,
          sustainGain: sustainGain,
          filS: fs,
          ampR: params.ampR,
          filR: params.filR,
          osc: osc,
          osc2: osc2,
          osc2Gain: osc2Gain,
          filter: filter,
          amp: amp,
          env: env,
          envAmt: envAmt,
          released: false
        };
      }

      function releaseVoice(v, when) {
        if (!v || v.released) return;
        v.released = true;
        voiceCount = Math.max(0, voiceCount - 1);
        var t = Math.max(ctx.currentTime, when || ctx.currentTime);
        if (t < v.start) t = v.start;
        var rel = envTime(v.ampR, 0.03, 4.5);
        var frel = envTime(v.filR, 0.03, 3.5);
        var level;
        if (t >= v.decayEnd) level = v.sustainGain;
        else if (t <= v.attackEnd) {
          var u = (t - v.start) / Math.max(0.001, v.attackEnd - v.start);
          level = v.peak * clamp(u, 0.2, 1);
        } else {
          var u2 = (t - v.attackEnd) / Math.max(0.001, v.decayEnd - v.attackEnd);
          level = v.peak + (v.sustainGain - v.peak) * clamp(u2, 0, 1);
        }
        level = Math.max(0.0001, level);
        v.amp.gain.cancelScheduledValues(t);
        v.amp.gain.setValueAtTime(level, t);
        v.amp.gain.exponentialRampToValueAtTime(0.0001, t + rel);
        var fLevel = t >= v.filDecayEnd ? v.filS : Math.max(0.0001, v.filS);
        v.env.offset.cancelScheduledValues(t);
        v.env.offset.setValueAtTime(Math.max(0.0001, fLevel), t);
        v.env.offset.exponentialRampToValueAtTime(0.0001, t + frel);
        var stopAt = t + Math.max(rel, frel) + 0.05;
        try {
          v.osc.stop(stopAt);
          v.osc2.stop(stopAt);
          v.env.stop(stopAt);
        } catch (err) { /* already stopped */ }
        disconnectLater([v.osc, v.osc2, v.osc2Gain, v.filter, v.amp, v.env, v.envAmt], stopAt);
      }

      function quickStop(v, when) {
        if (!v || v.released) return;
        v.released = true;
        voiceCount = Math.max(0, voiceCount - 1);
        var t = Math.max(ctx.currentTime, when || ctx.currentTime, v.start);
        try {
          v.amp.gain.cancelScheduledValues(t);
          v.amp.gain.setValueAtTime(Math.max(0.0001, v.sustainGain * 0.4), t);
          v.amp.gain.exponentialRampToValueAtTime(0.0001, t + 0.02);
          v.osc.stop(t + 0.03);
          v.osc2.stop(t + 0.03);
          v.env.stop(t + 0.03);
        } catch (err) { /* already stopped */ }
        disconnectLater([v.osc, v.osc2, v.osc2Gain, v.filter, v.amp, v.env, v.envAmt], t + 0.04);
      }

      function stackFor(source, pitch, create) {
        var map = stacks[source] || stacks.live;
        if (!map.has(pitch) && create) map.set(pitch, []);
        return map.get(pitch);
      }

      function trimPolyphony(when) {
        if (voiceCount < 28) return;
        ['seq', 'live'].some(function (source) {
          var map = stacks[source];
          var found = false;
          map.forEach(function (list) {
            if (found || !list.length) return;
            quickStop(list.shift(), when);
            found = true;
          });
          return found;
        });
      }

      function noteOn(pitch, vel, when, source, eventId) {
        var t = when == null ? ctx.currentTime : when;
        if (t < ctx.currentTime) t = ctx.currentTime;
        vel = clamp(vel || 100, 1, 127);
        source = source === 'seq' ? 'seq' : 'live';
        trimPolyphony(t);
        var list = stackFor(source, pitch, true);
        var voice = startVoice(pitch, vel, t);
        voice.eventId = eventId;
        list.push(voice);
      }

      function noteOff(pitch, when, source, eventId) {
        source = source === 'seq' ? 'seq' : 'live';
        var list = stackFor(source, pitch, false);
        if (!list || !list.length) return;
        var idx = 0;
        if (eventId != null) {
          idx = -1;
          for (var i = 0; i < list.length; i++) {
            if (list[i].eventId === eventId) { idx = i; break; }
          }
          if (idx < 0) return;
        }
        releaseVoice(list.splice(idx, 1)[0], when);
      }

      function panic(when) {
        var t = when || ctx.currentTime;
        ['live', 'seq'].forEach(function (source) {
          stacks[source].forEach(function (list) {
            while (list.length) quickStop(list.pop(), t);
          });
          stacks[source].clear();
        });
      }

      function setPreset(name) {
        var preset = presetByName(name);
        keys.forEach(function (id) { params[id] = preset.p[id]; });
        updateLfo();
        updateFx();
      }

      function setMod(value) {
        params.mod = clamp(value, 0, 127);
        updateLfo();
      }

      function setBend(norm) {
        var cents = clamp(norm, -1, 1) * 200;
        if (isOffline(ctx)) pitchNode.offset.setValueAtTime(cents, ctx.currentTime);
        else pitchNode.offset.setTargetAtTime(cents, ctx.currentTime, 0.012);
      }

      setPreset('Organ');
      var api = {
        output: fader,
        setPreset: setPreset,
        setMod: setMod,
        setBend: setBend,
        noteOn: noteOn,
        noteOff: noteOff,
        panic: panic
      };
      instruments.push(api);
      return api;
    }

    function createDrums() {
      var fader = ctx.createGain();
      fader.gain.value = 0.9;
      fader.connect(comp);
      var openHats = [];

      function choke(when) {
        openHats.forEach(function (g) {
          try {
            g.gain.cancelScheduledValues(when);
            g.gain.setValueAtTime(Math.max(0.0001, 0.05), when);
            g.gain.exponentialRampToValueAtTime(0.0001, when + 0.02);
          } catch (err) { /* ended */ }
        });
        openHats = [];
      }

      function hit(name, when, vel) {
        var t = when == null ? ctx.currentTime : when;
        if (!isOffline(ctx) && t < ctx.currentTime) t = ctx.currentTime;
        var v = clamp(vel || 110, 1, 127) / 127;
        var g;
        if (name === 'kick') {
          tone(t, 'sine', 156, 46, 0.95 * v, 0.004, 0.26).connect(fader);
          noiseBurst(t, 0.018, 0.18 * v, 'highpass', 1400, 0.7).connect(fader);
        } else if (name === 'snare') {
          tone(t, 'triangle', 196, 150, 0.28 * v, 0.002, 0.12).connect(fader);
          noiseBurst(t, 0.16, 0.34 * v, 'bandpass', 1800, 0.8).connect(fader);
        } else if (name === 'hat') {
          choke(t);
          noiseBurst(t, 0.045, 0.16 * v, 'highpass', 7000, 0.7).connect(fader);
        } else if (name === 'openhat') {
          choke(t);
          g = noiseBurst(t, 0.32, 0.13 * v, 'highpass', 6000, 0.6);
          g.connect(fader);
          openHats.push(g);
        } else if (name === 'clap') {
          noiseBurst(t, 0.02, 0.22 * v, 'bandpass', 1500, 0.8).connect(fader);
          noiseBurst(t + 0.012, 0.02, 0.2 * v, 'bandpass', 1500, 0.8).connect(fader);
          noiseBurst(t + 0.028, 0.14, 0.26 * v, 'bandpass', 1200, 0.7).connect(fader);
        } else if (name === 'tom') {
          tone(t, 'sine', 210, 92, 0.55 * v, 0.004, 0.28).connect(fader);
        } else if (name === 'rim') {
          tone(t, 'square', 880, 620, 0.16 * v, 0.001, 0.04).connect(fader);
          tone(t, 'triangle', 1480, 1480, 0.08 * v, 0.001, 0.03).connect(fader);
        } else if (name === 'cymbal') {
          tone(t, 'square', 430, 430, 0.05 * v, 0.004, 0.7).connect(fader);
          tone(t, 'square', 680, 680, 0.04 * v, 0.004, 0.55).connect(fader);
          tone(t, 'square', 1120, 1120, 0.035 * v, 0.002, 0.45).connect(fader);
          noiseBurst(t, 0.55, 0.07 * v, 'highpass', 5000, 0.5).connect(fader);
        }
      }

      function panic(when) {
        choke(when || ctx.currentTime);
      }

      var api = { output: fader, hit: hit, panic: panic };
      kits.push(api);
      return api;
    }

    function panic(when) {
      var t = when || ctx.currentTime;
      instruments.forEach(function (inst) { inst.panic(t); });
      kits.forEach(function (kit) { kit.panic(t); });
      extras.forEach(function (item) {
        item.nodes.forEach(function (n) {
          try {
            if (n.gain && n.gain.cancelScheduledValues) {
              n.gain.cancelScheduledValues(t);
              n.gain.setValueAtTime(0.0001, t);
            }
            if (n.stop) n.stop(t + 0.02);
          } catch (err) { /* ended */ }
        });
      });
      extras = [];
    }

    return {
      ctx: ctx,
      master: master,
      createInstrument: createInstrument,
      createDrums: createDrums,
      click: click,
      panic: panic
    };
  }

  function encodeWav(buffer) {
    var channels = buffer.numberOfChannels;
    var rate = buffer.sampleRate;
    var len = buffer.length;
    var block = channels * 2;
    var dataSize = len * block;
    var ab = new ArrayBuffer(44 + dataSize);
    var view = new DataView(ab);
    function str(offset, s) {
      var i;
      for (i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
    }
    str(0, 'RIFF');
    view.setUint32(4, 36 + dataSize, true);
    str(8, 'WAVE');
    str(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, channels, true);
    view.setUint32(24, rate, true);
    view.setUint32(28, rate * block, true);
    view.setUint16(32, block, true);
    view.setUint16(34, 16, true);
    str(36, 'data');
    view.setUint32(40, dataSize, true);
    var chans = [];
    var c, i, s, offset;
    for (c = 0; c < channels; c++) chans.push(buffer.getChannelData(c));
    offset = 44;
    for (i = 0; i < len; i++) {
      for (c = 0; c < channels; c++) {
        s = Math.max(-1, Math.min(1, chans[c][i]));
        view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
        offset += 2;
      }
    }
    return new Blob([ab], { type: 'audio/wav' });
  }

  global.BeatEngine = {
    PRESETS: PRESETS,
    DRUMS: DRUMS,
    presetByName: presetByName,
    createMix: createMix,
    encodeWav: encodeWav,
    midiFreq: midiFreq
  };
})(window);
