export const BEATS = [
  { id: "party", label: "Party Pop", emoji: "🎉", bpm: 112 },
  { id: "march", label: "Marching", emoji: "🥁", bpm: 100 },
  { id: "space", label: "Space Bounce", emoji: "🚀", bpm: 96 },
  { id: "silly", label: "Silly Walk", emoji: "🤪", bpm: 120 },
];

const PATTERNS = {
  party: {
    kick:  [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0],
    snare: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0],
    hat:   [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    bass:  [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 0],
    bassNotes: [110, 110, 110, 146, 146, 146, 98, 98, 110, 110, 130, 146, 146, 164, 146, 110],
  },
  march: {
    kick:  [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    snare: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 1],
    hat:   [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
    bass:  [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
    bassNotes: [98, 98, 98, 98, 123, 123, 123, 123, 110, 110, 110, 110, 98, 98, 87, 87],
  },
  space: {
    kick:  [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 0, 0],
    snare: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0],
    hat:   [1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1],
    bass:  [1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 1, 0],
    bassNotes: [82, 82, 82, 82, 98, 98, 98, 110, 82, 82, 123, 123, 110, 110, 98, 73],
  },
  silly: {
    kick:  [1, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0],
    snare: [0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1],
    hat:   [1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1],
    bass:  [1, 0, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 1, 0, 1, 0],
    bassNotes: [130, 130, 164, 164, 146, 146, 130, 123, 130, 130, 174, 174, 164, 146, 130, 110],
  },
};

export class BeatPlayer {
  constructor(context, destination) {
    this.context = context;
    this.destination = destination;
    this.beatId = "party";
    this.playing = false;
    this.step = 0;
    this.nextTime = 0;
    this.timer = null;
    this.output = context.createGain();
    this.output.gain.value = 0.55;
    this.output.connect(destination);
  }

  setDestination(destination) {
    this.output.disconnect();
    this.destination = destination;
    this.output.connect(destination);
  }

  setBeat(id) {
    this.beatId = PATTERNS[id] ? id : "party";
  }

  start() {
    if (this.playing) return;
    this.playing = true;
    this.step = 0;
    this.nextTime = this.context.currentTime + 0.05;
    this._tick();
  }

  stop() {
    this.playing = false;
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  _tick() {
    if (!this.playing) return;
    const beat = BEATS.find((item) => item.id === this.beatId) || BEATS[0];
    const pattern = PATTERNS[this.beatId];
    const stepDur = 60 / beat.bpm / 4;
    while (this.nextTime < this.context.currentTime + 0.12) {
      this._scheduleStep(pattern, this.step, this.nextTime);
      this.nextTime += stepDur;
      this.step = (this.step + 1) % 16;
    }
    this.timer = setTimeout(() => this._tick(), 25);
  }

  _scheduleStep(pattern, step, time) {
    if (pattern.kick[step]) this._kick(time);
    if (pattern.snare[step]) this._snare(time);
    if (pattern.hat[step]) this._hat(time);
    if (pattern.bass[step]) this._bass(time, pattern.bassNotes[step]);
  }

  _kick(time) {
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(140, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.12);
    gain.gain.setValueAtTime(0.9, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.22);
    osc.connect(gain);
    gain.connect(this.output);
    osc.start(time);
    osc.stop(time + 0.24);
  }

  _snare(time) {
    const noise = this.context.createBufferSource();
    noise.buffer = noiseBuffer(this.context, 0.2);
    const filter = this.context.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 900;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(0.35, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.16);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.output);
    noise.start(time);
    noise.stop(time + 0.18);

    const tone = this.context.createOscillator();
    const toneGain = this.context.createGain();
    tone.frequency.setValueAtTime(180, time);
    toneGain.gain.setValueAtTime(0.18, time);
    toneGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.1);
    tone.connect(toneGain);
    toneGain.connect(this.output);
    tone.start(time);
    tone.stop(time + 0.12);
  }

  _hat(time) {
    const noise = this.context.createBufferSource();
    noise.buffer = noiseBuffer(this.context, 0.06);
    const filter = this.context.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 7000;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(0.12, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.05);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.output);
    noise.start(time);
    noise.stop(time + 0.06);
  }

  _bass(time, freq) {
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    const filter = this.context.createBiquadFilter();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, time);
    filter.type = "lowpass";
    filter.frequency.value = 500;
    gain.gain.setValueAtTime(0.22, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.18);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.output);
    osc.start(time);
    osc.stop(time + 0.2);
  }
}

function noiseBuffer(context, seconds) {
  const length = Math.max(1, Math.floor(context.sampleRate * seconds));
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}
