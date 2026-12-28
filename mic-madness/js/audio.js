import { createEffectChain } from "./effects.js";
import { reverseBuffer } from "./wav.js";

const AudioContextClass = window.AudioContext || window.webkitAudioContext;

export class MicEngine {
  constructor() {
    this.context = null;
    this.stream = null;
    this.source = null;
    this.analyser = null;
    this.inputGain = null;
    this.effectChain = null;
    this.effectId = "normal";
    this.monitorGain = null;
    this.monitorOn = false;
    this.effectDest = null;
    this.dryDest = null;
    this.playback = null;
    this.deviceId = "";
  }

  get ready() {
    return Boolean(this.context && this.stream);
  }

  async ensureContext() {
    if (!AudioContextClass) {
      throw new Error("This browser cannot play Web Audio sounds.");
    }
    if (!this.context) {
      this.context = new AudioContextClass();
      this.monitorGain = this.context.createGain();
      this.monitorGain.gain.value = 0;
      this.monitorGain.connect(this.context.destination);
    }
    if (this.context.state === "suspended") {
      await this.context.resume();
    }
    return this.context;
  }

  async startMic(deviceId = this.deviceId) {
    await this.ensureContext();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      const error = new Error("This browser cannot use a microphone.");
      error.code = "unsupported";
      throw error;
    }
    if (!window.isSecureContext) {
      const error = new Error("The microphone needs a secure page (https).");
      error.code = "insecure";
      throw error;
    }

    this.stopMic(false);

    const audio = {
      echoCancellation: false,
      noiseSuppression: false,
      autoGainControl: false,
    };
    if (deviceId) audio.deviceId = { exact: deviceId };

    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio, video: false });
    } catch (error) {
      if (deviceId) {
        this.stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
          },
          video: false,
        });
      } else {
        throw error;
      }
    }

    const track = this.stream.getAudioTracks()[0];
    this.deviceId = track?.getSettings?.().deviceId || deviceId || "";

    this.source = this.context.createMediaStreamSource(this.stream);
    this.inputGain = this.context.createGain();
    this.inputGain.gain.value = 1;
    this.analyser = this.context.createAnalyser();
    this.analyser.fftSize = 2048;
    this.analyser.smoothingTimeConstant = 0.72;

    this.dryDest = this.context.createMediaStreamDestination();
    this.effectDest = this.context.createMediaStreamDestination();

    this.source.connect(this.inputGain);
    this.inputGain.connect(this.analyser);
    this.inputGain.connect(this.dryDest);
    this._rebuildLiveEffect();
    return this.stream;
  }

  stopMic(closeContext = false) {
    this.stopPlayback();
    if (this.effectChain) {
      this.effectChain.stop();
      this.effectChain = null;
    }
    if (this.source) {
      try {
        this.source.disconnect();
      } catch {
        // Already disconnected.
      }
      this.source = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop());
      this.stream = null;
    }
    if (closeContext && this.context) {
      this.context.close();
      this.context = null;
    }
  }

  setEffect(effectId) {
    this.effectId = effectId;
    if (this.ready) this._rebuildLiveEffect();
  }

  setMonitor(on) {
    this.monitorOn = Boolean(on);
    if (this.monitorGain) {
      this.monitorGain.gain.setTargetAtTime(this.monitorOn ? 1 : 0, this.context.currentTime, 0.02);
    }
  }

  _rebuildLiveEffect() {
    if (this.effectChain) {
      try {
        this.effectChain.output.disconnect();
      } catch {
        // Already disconnected.
      }
      this.effectChain.stop();
    }
    this.effectChain = createEffectChain(this.context, this.effectId);
    this.inputGain.connect(this.effectChain.input);
    this.effectChain.output.connect(this.monitorGain);
    this.effectChain.output.connect(this.effectDest);
  }

  async listMics() {
    if (!navigator.mediaDevices?.enumerateDevices) return [];
    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices.filter((device) => device.kind === "audioinput");
  }

  getDryStream() {
    return this.dryDest?.stream || this.stream;
  }

  getEffectStream() {
    return this.effectDest?.stream || this.stream;
  }

  pickRecorderMime() {
    if (typeof MediaRecorder === "undefined") return "";
    const types = [
      "audio/webm;codecs=opus",
      "audio/webm",
      "audio/mp4",
      "audio/ogg;codecs=opus",
      "audio/ogg",
    ];
    return types.find((type) => MediaRecorder.isTypeSupported(type)) || "";
  }

  startRecorder(stream, onStop) {
    if (typeof MediaRecorder === "undefined") {
      throw new Error("This browser cannot record audio.");
    }
    const mimeType = this.pickRecorderMime();
    const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
    const chunks = [];
    recorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) chunks.push(event.data);
    };
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: recorder.mimeType || mimeType || "audio/webm" });
      onStop(blob);
    };
    recorder.start(200);
    return recorder;
  }

  async blobToBuffer(blob) {
    await this.ensureContext();
    const data = await blob.arrayBuffer();
    return this.context.decodeAudioData(data.slice(0));
  }

  stopPlayback() {
    if (!this.playback) return;
    try {
      this.playback.source.stop();
    } catch {
      // Already stopped.
    }
    if (this.playback.chain) this.playback.chain.stop();
    this.playback = null;
  }

  playBuffer(buffer, options = {}) {
    this.stopPlayback();
    const {
      effectId = "normal",
      reverse = false,
      rate = 1,
      destination = this.context.destination,
      onEnded = null,
    } = options;

    const playable = reverse ? reverseBuffer(this.context, buffer) : buffer;
    const source = this.context.createBufferSource();
    source.buffer = playable;
    source.playbackRate.value = rate;
    const chain = createEffectChain(this.context, effectId);
    source.connect(chain.input);
    chain.output.connect(destination);
    source.onended = () => {
      if (this.playback && this.playback.source === source) {
        chain.stop();
        this.playback = null;
        if (onEnded) onEnded();
      }
    };
    source.start();
    this.playback = { source, chain };
    return source;
  }
}

export function rmsFromAnalyser(analyser) {
  const data = new Uint8Array(analyser.fftSize);
  analyser.getByteTimeDomainData(data);
  let sum = 0;
  for (let i = 0; i < data.length; i += 1) {
    const v = (data[i] - 128) / 128;
    sum += v * v;
  }
  return Math.sqrt(sum / data.length);
}

export function peakFromAnalyser(analyser) {
  const data = new Uint8Array(analyser.fftSize);
  analyser.getByteTimeDomainData(data);
  let peak = 0;
  for (let i = 0; i < data.length; i += 1) {
    peak = Math.max(peak, Math.abs(data[i] - 128) / 128);
  }
  return peak;
}
