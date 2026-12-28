import { PitchShifter } from "./pitch.js";

export const EFFECTS = [
  { id: "normal", label: "Just Me", emoji: "🙂" },
  { id: "robot", label: "Robot", emoji: "🤖" },
  { id: "chipmunk", label: "Chipmunk", emoji: "🐿️" },
  { id: "monster", label: "Monster", emoji: "👹" },
  { id: "alien", label: "Alien", emoji: "👽" },
  { id: "radio", label: "Walkie", emoji: "📻" },
  { id: "cave", label: "Cave", emoji: "🦇" },
  { id: "stadium", label: "Stadium", emoji: "🏟️" },
];

export function createEffectChain(context, effectId) {
  const input = context.createGain();
  const output = context.createGain();
  const extras = [];
  const id = effectId || "normal";

  const finish = (node) => {
    node.connect(output);
    return {
      input,
      output,
      stop() {
        extras.forEach((item) => {
          try {
            if (typeof item.stop === "function") item.stop();
            if (typeof item.disconnect === "function") item.disconnect();
          } catch {
            // Node may already be stopped.
          }
        });
        try {
          input.disconnect();
          output.disconnect();
        } catch {
          // Already disconnected.
        }
      },
    };
  };

  if (id === "robot") {
    const ring = context.createGain();
    ring.gain.value = 0;
    const carrier = context.createOscillator();
    carrier.type = "square";
    carrier.frequency.value = 48;
    carrier.connect(ring.gain);
    carrier.start();
    extras.push(carrier);

    const shaper = context.createWaveShaper();
    shaper.curve = distortionCurve(18);
    shaper.oversample = "2x";
    const band = context.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = 1400;
    band.Q.value = 0.8;
    const makeup = context.createGain();
    makeup.gain.value = 1.35;

    input.connect(ring);
    ring.connect(shaper);
    shaper.connect(band);
    band.connect(makeup);
    return finish(makeup);
  }

  if (id === "chipmunk" || id === "monster") {
    const shifter = new PitchShifter(context);
    shifter.setRatio(id === "chipmunk" ? 1.72 : 0.58);
    extras.push(shifter);
    const tone = context.createBiquadFilter();
    tone.type = id === "chipmunk" ? "highshelf" : "lowshelf";
    tone.frequency.value = id === "chipmunk" ? 1800 : 280;
    tone.gain.value = id === "chipmunk" ? 4 : 6;
    input.connect(shifter.input);
    shifter.output.connect(tone);
    return finish(tone);
  }

  if (id === "alien") {
    const ring = context.createGain();
    ring.gain.value = 0;
    const carrier = context.createOscillator();
    carrier.type = "sine";
    carrier.frequency.value = 420;
    const wobble = context.createOscillator();
    wobble.type = "sine";
    wobble.frequency.value = 5.5;
    const wobbleDepth = context.createGain();
    wobbleDepth.gain.value = 90;
    wobble.connect(wobbleDepth);
    wobbleDepth.connect(carrier.frequency);
    carrier.connect(ring.gain);
    carrier.start();
    wobble.start();
    extras.push(carrier, wobble);

    const air = context.createBiquadFilter();
    air.type = "highpass";
    air.frequency.value = 240;
    const sparkle = context.createBiquadFilter();
    sparkle.type = "peaking";
    sparkle.frequency.value = 2400;
    sparkle.gain.value = 6;
    sparkle.Q.value = 1.1;
    const makeup = context.createGain();
    makeup.gain.value = 1.5;

    input.connect(ring);
    ring.connect(air);
    air.connect(sparkle);
    sparkle.connect(makeup);
    return finish(makeup);
  }

  if (id === "radio") {
    const high = context.createBiquadFilter();
    high.type = "highpass";
    high.frequency.value = 520;
    high.Q.value = 0.7;
    const low = context.createBiquadFilter();
    low.type = "lowpass";
    low.frequency.value = 2400;
    low.Q.value = 0.8;
    const shaper = context.createWaveShaper();
    shaper.curve = distortionCurve(42);
    shaper.oversample = "4x";
    const crunch = context.createGain();
    crunch.gain.value = 1.15;

    const staticGain = context.createGain();
    staticGain.gain.value = 0.035;
    const noise = context.createBufferSource();
    noise.buffer = noiseBuffer(context, 1.5);
    noise.loop = true;
    const noiseFilter = context.createBiquadFilter();
    noiseFilter.type = "bandpass";
    noiseFilter.frequency.value = 1800;
    noiseFilter.Q.value = 0.6;
    noise.connect(noiseFilter);
    noiseFilter.connect(staticGain);
    noise.start();
    extras.push(noise);

    input.connect(high);
    high.connect(low);
    low.connect(shaper);
    shaper.connect(crunch);
    crunch.connect(output);
    staticGain.connect(output);
    return {
      input,
      output,
      stop() {
        extras.forEach((item) => {
          try {
            item.stop();
          } catch {
            // Already stopped.
          }
        });
        try {
          input.disconnect();
          output.disconnect();
        } catch {
          // Already disconnected.
        }
      },
    };
  }

  if (id === "cave") {
    const dry = context.createGain();
    dry.gain.value = 0.72;
    const wet = context.createGain();
    wet.gain.value = 0.55;
    const delay = context.createDelay(1.5);
    delay.delayTime.value = 0.32;
    const feedback = context.createGain();
    feedback.gain.value = 0.48;
    const dark = context.createBiquadFilter();
    dark.type = "lowpass";
    dark.frequency.value = 1700;

    input.connect(dry);
    dry.connect(output);
    input.connect(delay);
    delay.connect(dark);
    dark.connect(feedback);
    feedback.connect(delay);
    dark.connect(wet);
    wet.connect(output);
    return {
      input,
      output,
      stop() {
        try {
          input.disconnect();
          output.disconnect();
        } catch {
          // Already disconnected.
        }
      },
    };
  }

  if (id === "stadium") {
    const dry = context.createGain();
    dry.gain.value = 0.62;
    const wet = context.createGain();
    wet.gain.value = 0.7;
    const convolver = context.createConvolver();
    convolver.buffer = stadiumImpulse(context);
    input.connect(dry);
    dry.connect(output);
    input.connect(convolver);
    convolver.connect(wet);
    wet.connect(output);
    return {
      input,
      output,
      stop() {
        try {
          input.disconnect();
          output.disconnect();
        } catch {
          // Already disconnected.
        }
      },
    };
  }

  input.connect(output);
  return finish(output);
}

function distortionCurve(amount) {
  const n = 2048;
  const curve = new Float32Array(n);
  const k = amount;
  for (let i = 0; i < n; i += 1) {
    const x = (i * 2) / n - 1;
    curve[i] = ((1 + k) * x) / (1 + k * Math.abs(x));
  }
  return curve;
}

function noiseBuffer(context, seconds) {
  const length = Math.floor(context.sampleRate * seconds);
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

function stadiumImpulse(context) {
  const seconds = 2.6;
  const length = Math.floor(context.sampleRate * seconds);
  const buffer = context.createBuffer(2, length, context.sampleRate);
  for (let c = 0; c < 2; c += 1) {
    const data = buffer.getChannelData(c);
    for (let i = 0; i < length; i += 1) {
      const t = i / length;
      const envelope = Math.pow(1 - t, 2.4);
      const early = i < context.sampleRate * 0.04 ? 1.4 : 1;
      data[i] = (Math.random() * 2 - 1) * envelope * early * (c === 0 ? 1 : 0.92);
    }
  }
  return buffer;
}
