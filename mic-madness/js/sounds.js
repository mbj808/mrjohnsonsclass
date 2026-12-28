function envGain(context, start, peak, attack, hold, release) {
  const gain = context.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(peak, start + attack);
  gain.gain.setValueAtTime(peak, start + attack + hold);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + attack + hold + release);
  return gain;
}

function noise(context, seconds) {
  const length = Math.max(1, Math.floor(context.sampleRate * seconds));
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  const source = context.createBufferSource();
  source.buffer = buffer;
  return source;
}

function tone(context, type, freq, start, duration, destination, peak = 0.2) {
  const osc = context.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  const gain = envGain(context, start, peak, 0.01, Math.max(0.01, duration - 0.05), 0.04);
  osc.connect(gain);
  gain.connect(destination);
  osc.start(start);
  osc.stop(start + duration + 0.05);
  return osc;
}

export const SOUNDS = [
  { id: "drumroll", label: "Drumroll", emoji: "🥁", color: "#ff6b6b" },
  { id: "applause", label: "Applause", emoji: "👏", color: "#ffd93d" },
  { id: "boing", label: "Boing", emoji: "🏀", color: "#6bcB77" },
  { id: "airhorn", label: "Air Horn", emoji: "📣", color: "#4d96ff" },
  { id: "laugh", label: "Laughs", emoji: "😂", color: "#ff8fab" },
  { id: "rimshot", label: "Rimshot", emoji: "🥁", color: "#c77dff" },
  { id: "slide", label: "Slide", emoji: "🎺", color: "#ff9f1c" },
  { id: "pop", label: "Pop", emoji: "🎈", color: "#2ec4b6" },
  { id: "trombone", label: "Sad Horn", emoji: "😢", color: "#90be6d" },
  { id: "ding", label: "Ding", emoji: "🔔", color: "#f72585" },
  { id: "whoosh", label: "Whoosh", emoji: "💨", color: "#4895ef" },
  { id: "thunder", label: "Thunder", emoji: "⛈️", color: "#577590" },
];

export function playSound(context, id, destination = context.destination) {
  const now = context.currentTime + 0.01;
  const master = context.createGain();
  master.gain.value = 0.9;
  master.connect(destination);

  if (id === "drumroll") {
    for (let i = 0; i < 28; i += 1) {
      const t = now + i * (0.07 - i * 0.0012);
      const hit = noise(context, 0.08);
      const filter = context.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 1800 + (i % 3) * 200;
      const gain = envGain(context, t, 0.22 + i * 0.008, 0.002, 0.01, 0.05);
      hit.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      hit.start(t);
      hit.stop(t + 0.09);
    }
    const crash = noise(context, 0.6);
    const crashFilter = context.createBiquadFilter();
    crashFilter.type = "highpass";
    crashFilter.frequency.value = 4000;
    const crashGain = envGain(context, now + 1.7, 0.28, 0.005, 0.05, 0.5);
    crash.connect(crashFilter);
    crashFilter.connect(crashGain);
    crashGain.connect(master);
    crash.start(now + 1.7);
    crash.stop(now + 2.3);
    return;
  }

  if (id === "applause") {
    for (let i = 0; i < 46; i += 1) {
      const t = now + Math.random() * 1.8;
      const clap = noise(context, 0.07);
      const filter = context.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 900 + Math.random() * 1800;
      filter.Q.value = 0.7;
      const gain = envGain(context, t, 0.12 + Math.random() * 0.1, 0.002, 0.008, 0.04);
      clap.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      clap.start(t);
      clap.stop(t + 0.08);
    }
    return;
  }

  if (id === "boing") {
    const osc = context.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.55);
    const vibrato = context.createOscillator();
    vibrato.frequency.value = 14;
    const vibGain = context.createGain();
    vibGain.gain.value = 28;
    vibrato.connect(vibGain);
    vibGain.connect(osc.frequency);
    const gain = envGain(context, now, 0.28, 0.01, 0.2, 0.35);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    vibrato.start(now);
    osc.stop(now + 0.65);
    vibrato.stop(now + 0.65);
    return;
  }

  if (id === "airhorn") {
    [220, 277, 330].forEach((freq, index) => {
      const osc = context.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(freq * 0.92, now);
      osc.frequency.linearRampToValueAtTime(freq, now + 0.08);
      const gain = envGain(context, now, 0.12, 0.03, 0.7, 0.18);
      const filter = context.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 1800;
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      osc.start(now);
      osc.stop(now + 1.0);
      if (index === 0) {
        osc.frequency.linearRampToValueAtTime(freq * 0.97, now + 0.9);
      }
    });
    return;
  }

  if (id === "laugh") {
    for (let i = 0; i < 7; i += 1) {
      const t = now + i * 0.18;
      const osc = context.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(420 + (i % 2) * 40, t);
      osc.frequency.exponentialRampToValueAtTime(280, t + 0.12);
      const formant = context.createBiquadFilter();
      formant.type = "bandpass";
      formant.frequency.value = 900;
      formant.Q.value = 2.2;
      const gain = envGain(context, t, 0.22, 0.01, 0.05, 0.08);
      osc.connect(formant);
      formant.connect(gain);
      gain.connect(master);
      osc.start(t);
      osc.stop(t + 0.16);
    }
    return;
  }

  if (id === "rimshot") {
    tone(context, "sine", 140, now, 0.12, master, 0.28);
    const snare = noise(context, 0.18);
    const snareFilter = context.createBiquadFilter();
    snareFilter.type = "highpass";
    snareFilter.frequency.value = 1200;
    const snareGain = envGain(context, now + 0.16, 0.26, 0.002, 0.02, 0.12);
    snare.connect(snareFilter);
    snareFilter.connect(snareGain);
    snareGain.connect(master);
    snare.start(now + 0.16);
    snare.stop(now + 0.36);
    const hat = noise(context, 0.25);
    const hatFilter = context.createBiquadFilter();
    hatFilter.type = "highpass";
    hatFilter.frequency.value = 6000;
    const hatGain = envGain(context, now + 0.32, 0.16, 0.002, 0.03, 0.18);
    hat.connect(hatFilter);
    hatFilter.connect(hatGain);
    hatGain.connect(master);
    hat.start(now + 0.32);
    hat.stop(now + 0.58);
    return;
  }

  if (id === "slide") {
    const osc = context.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.28);
    osc.frequency.exponentialRampToValueAtTime(360, now + 0.7);
    const gain = envGain(context, now, 0.2, 0.02, 0.4, 0.2);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + 0.75);
    return;
  }

  if (id === "pop") {
    const osc = context.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(680, now);
    osc.frequency.exponentialRampToValueAtTime(90, now + 0.12);
    const gain = envGain(context, now, 0.32, 0.002, 0.02, 0.1);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + 0.16);
    return;
  }

  if (id === "trombone") {
    const notes = [311, 294, 277, 247];
    notes.forEach((freq, i) => {
      const t = now + i * 0.28;
      const osc = context.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.linearRampToValueAtTime(freq * 0.97, t + 0.24);
      const filter = context.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 900;
      const gain = envGain(context, t, 0.16, 0.03, 0.16, 0.08);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      osc.start(t);
      osc.stop(t + 0.3);
    });
    return;
  }

  if (id === "ding") {
    tone(context, "sine", 880, now, 0.7, master, 0.22);
    tone(context, "sine", 1320, now, 0.55, master, 0.1);
    tone(context, "triangle", 1760, now, 0.35, master, 0.05);
    return;
  }

  if (id === "whoosh") {
    const src = noise(context, 0.55);
    const filter = context.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = 0.8;
    filter.frequency.setValueAtTime(400, now);
    filter.frequency.exponentialRampToValueAtTime(2400, now + 0.22);
    filter.frequency.exponentialRampToValueAtTime(300, now + 0.5);
    const gain = envGain(context, now, 0.28, 0.04, 0.12, 0.28);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(now);
    src.stop(now + 0.55);
    return;
  }

  if (id === "thunder") {
    const src = noise(context, 1.6);
    const filter = context.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(280, now);
    filter.frequency.exponentialRampToValueAtTime(80, now + 1.4);
    const gain = envGain(context, now, 0.4, 0.02, 0.2, 1.2);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(now);
    src.stop(now + 1.6);
    tone(context, "sine", 55, now, 0.8, master, 0.18);
  }
}
