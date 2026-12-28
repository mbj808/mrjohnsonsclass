/**
 * Delay-line pitch shifter built from native Web Audio nodes.
 * Works in Chrome, Safari, and Edge without AudioWorklet.
 */
export class PitchShifter {
  constructor(context) {
    this.context = context;
    this.input = context.createGain();
    this.output = context.createGain();
    this.ratio = 1;

    this.bufferTime = 0.09;
    this.fadeTime = 0.03;

    this.delay1 = context.createDelay(1);
    this.delay2 = context.createDelay(1);
    this.mix1 = context.createGain();
    this.mix2 = context.createGain();
    this.mix1.gain.value = 0;
    this.mix2.gain.value = 0;

    this.input.connect(this.delay1);
    this.input.connect(this.delay2);
    this.delay1.connect(this.mix1);
    this.delay2.connect(this.mix2);
    this.mix1.connect(this.output);
    this.mix2.connect(this.output);

    this.shiftDown = this._delayBuffer(false);
    this.shiftUp = this._delayBuffer(true);
    this.fadeBuffer = this._fadeBuffer();

    this.modDown1 = this._loopSource(this.shiftDown);
    this.modDown2 = this._loopSource(this.shiftDown);
    this.modUp1 = this._loopSource(this.shiftUp);
    this.modUp2 = this._loopSource(this.shiftUp);

    this.downGain1 = context.createGain();
    this.downGain2 = context.createGain();
    this.upGain1 = context.createGain();
    this.upGain2 = context.createGain();
    this.downGain1.gain.value = 1;
    this.downGain2.gain.value = 1;
    this.upGain1.gain.value = 0;
    this.upGain2.gain.value = 0;

    this.depth1 = context.createGain();
    this.depth2 = context.createGain();
    this.depth1.gain.value = 0;
    this.depth2.gain.value = 0;

    this.modDown1.connect(this.downGain1);
    this.modDown2.connect(this.downGain2);
    this.modUp1.connect(this.upGain1);
    this.modUp2.connect(this.upGain2);
    this.downGain1.connect(this.depth1);
    this.downGain2.connect(this.depth2);
    this.upGain1.connect(this.depth1);
    this.upGain2.connect(this.depth2);
    this.depth1.connect(this.delay1.delayTime);
    this.depth2.connect(this.delay2.delayTime);

    this.fade1 = this._loopSource(this.fadeBuffer);
    this.fade2 = this._loopSource(this.fadeBuffer);
    this.fade1.connect(this.mix1.gain);
    this.fade2.connect(this.mix2.gain);

    const startAt = context.currentTime + 0.05;
    const offset = this.bufferTime - this.fadeTime;
    this.modDown1.start(startAt);
    this.modUp1.start(startAt);
    this.fade1.start(startAt);
    this.modDown2.start(startAt + offset);
    this.modUp2.start(startAt + offset);
    this.fade2.start(startAt + offset);

    this.setRatio(1);
  }

  _loopSource(buffer) {
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    return source;
  }

  _fadeBuffer() {
    const { context, bufferTime, fadeTime } = this;
    const length1 = Math.floor(bufferTime * context.sampleRate);
    const length2 = Math.floor((bufferTime - 2 * fadeTime) * context.sampleRate);
    const length = Math.max(1, length1 + Math.max(0, length2));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    const fadeLength = Math.max(1, Math.floor(fadeTime * context.sampleRate));
    const fadeOutStart = Math.max(fadeLength, length1 - fadeLength);

    for (let i = 0; i < length1; i += 1) {
      if (i < fadeLength) {
        data[i] = Math.sqrt(i / fadeLength);
      } else if (i >= fadeOutStart) {
        data[i] = Math.sqrt(Math.max(0, 1 - (i - fadeOutStart) / fadeLength));
      } else {
        data[i] = 1;
      }
    }
    return buffer;
  }

  _delayBuffer(shiftUp) {
    const { context, bufferTime, fadeTime } = this;
    const length1 = Math.floor(bufferTime * context.sampleRate);
    const length2 = Math.floor((bufferTime - 2 * fadeTime) * context.sampleRate);
    const length = Math.max(1, length1 + Math.max(0, length2));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length1; i += 1) {
      data[i] = shiftUp ? (length1 - i) / length1 : i / length1;
    }
    return buffer;
  }

  setRatio(ratio) {
    const next = Math.min(2.2, Math.max(0.45, Number(ratio) || 1));
    this.ratio = next;
    const now = this.context.currentTime;
    const up = next >= 1;
    this.downGain1.gain.setTargetAtTime(up ? 0 : 1, now, 0.01);
    this.downGain2.gain.setTargetAtTime(up ? 0 : 1, now, 0.01);
    this.upGain1.gain.setTargetAtTime(up ? 1 : 0, now, 0.01);
    this.upGain2.gain.setTargetAtTime(up ? 1 : 0, now, 0.01);

    // Delay slope sets the pitch ratio: ratio ≈ 1 ± depth / bufferTime.
    const depth = Math.abs(next - 1) * this.bufferTime;
    this.depth1.gain.setTargetAtTime(depth, now, 0.015);
    this.depth2.gain.setTargetAtTime(depth, now, 0.015);
  }

  disconnect() {
    try {
      this.modDown1.stop();
      this.modDown2.stop();
      this.modUp1.stop();
      this.modUp2.stop();
      this.fade1.stop();
      this.fade2.stop();
    } catch {
      // Sources may already be stopped.
    }
    this.input.disconnect();
    this.output.disconnect();
  }
}
