export class Visualizer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.analyser = null;
    this.running = false;
    this.mode = "bars";
  }

  setAnalyser(analyser) {
    this.analyser = analyser;
  }

  start() {
    if (this.running) return;
    this.running = true;
    const draw = () => {
      if (!this.running) return;
      this._draw();
      requestAnimationFrame(draw);
    };
    requestAnimationFrame(draw);
  }

  stop() {
    this.running = false;
  }

  resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = this.canvas.clientWidth || 320;
    const height = this.canvas.clientHeight || 160;
    this.canvas.width = Math.floor(width * ratio);
    this.canvas.height = Math.floor(height * ratio);
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  _draw() {
    const width = this.canvas.clientWidth || 320;
    const height = this.canvas.clientHeight || 160;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, width, height);

    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, "#fff4c2");
    gradient.addColorStop(1, "#d7f3ff");
    ctx.fillStyle = gradient;
    roundRect(ctx, 0, 0, width, height, 18);
    ctx.fill();

    if (!this.analyser) {
      ctx.fillStyle = "#5b4b8a";
      ctx.font = "700 18px Trebuchet MS, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Turn on the mic to see the waves!", width / 2, height / 2);
      return;
    }

    const bins = this.analyser.frequencyBinCount;
    const freq = new Uint8Array(bins);
    this.analyser.getByteFrequencyData(freq);
    const bars = 28;
    const gap = 4;
    const barWidth = (width - 24 - gap * (bars - 1)) / bars;
    for (let i = 0; i < bars; i += 1) {
      const start = Math.floor((i / bars) * bins * 0.7);
      const end = Math.max(start + 1, Math.floor(((i + 1) / bars) * bins * 0.7));
      let peak = 0;
      for (let j = start; j < end; j += 1) peak = Math.max(peak, freq[j]);
      const value = Math.min(1, Math.pow(peak / 255, 0.72) * 1.35);
      const barHeight = Math.max(8, value * (height - 28));
      const x = 12 + i * (barWidth + gap);
      const y = height - 12 - barHeight;
      ctx.fillStyle = `hsl(${200 + i * 5}, 90%, ${48 + value * 18}%)`;
      roundRect(ctx, x, y, barWidth, barHeight, 6);
      ctx.fill();
    }

    const wave = new Uint8Array(this.analyser.fftSize);
    this.analyser.getByteTimeDomainData(wave);
    ctx.beginPath();
    ctx.strokeStyle = "rgba(91, 75, 138, 0.85)";
    ctx.lineWidth = 3;
    for (let i = 0; i < wave.length; i += 1) {
      const x = (i / (wave.length - 1)) * width;
      const y = (wave[i] / 255) * (height * 0.55) + height * 0.18;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

function roundRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}
