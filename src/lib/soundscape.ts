/** Web Audio ambience layers that mix independently of the YouTube music player. */

export type LayerId = "rain" | "pulse" | "keys";

export interface SoundscapeSettings {
  enabled: Record<LayerId, boolean>;
  volume: Record<LayerId, number>;
  master: number;
}

export const DEFAULT_SOUNDSCAPE: SoundscapeSettings = {
  enabled: { rain: false, pulse: false, keys: false },
  volume: { rain: 0.5, pulse: 0.35, keys: 0.25 },
  master: 0.7,
};

export class SoundscapeEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private gains: Record<LayerId, GainNode> | null = null;
  private rainSource: AudioBufferSourceNode | null = null;
  private pulseTimer: number | null = null;
  private lastKeyTime = 0;
  private noiseBuffer: AudioBuffer | null = null;
  private keyHandler: ((event: KeyboardEvent) => void) | null = null;

  private init() {
    if (this.ctx) return;
    const ctx = new AudioContext();
    const master = ctx.createGain();
    master.connect(ctx.destination);

    const gains = {
      rain: ctx.createGain(),
      pulse: ctx.createGain(),
      keys: ctx.createGain(),
    };
    Object.values(gains).forEach((gain) => gain.connect(master));

    const length = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;

    this.ctx = ctx;
    this.master = master;
    this.gains = gains;
    this.noiseBuffer = buffer;
  }

  private startRain() {
    if (!this.ctx || !this.gains || !this.noiseBuffer || this.rainSource) return;
    const source = this.ctx.createBufferSource();
    source.buffer = this.noiseBuffer;
    source.loop = true;

    const lowpass = this.ctx.createBiquadFilter();
    lowpass.type = "lowpass";
    lowpass.frequency.value = 1100;
    const highpass = this.ctx.createBiquadFilter();
    highpass.type = "highpass";
    highpass.frequency.value = 180;

    source.connect(highpass);
    highpass.connect(lowpass);
    lowpass.connect(this.gains.rain);
    source.start();
    this.rainSource = source;
  }

  private stopRain() {
    if (!this.rainSource) return;
    try {
      this.rainSource.stop();
      this.rainSource.disconnect();
    } catch {
      // Already stopped.
    }
    this.rainSource = null;
  }

  private triggerPulse() {
    const ctx = this.ctx;
    const gain = this.gains?.pulse;
    if (!ctx || !gain) return;
    const now = ctx.currentTime;

    // Soft kick
    const osc = ctx.createOscillator();
    const kickGain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.exponentialRampToValueAtTime(45, now + 0.14);
    kickGain.gain.setValueAtTime(0.9, now);
    kickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(kickGain);
    kickGain.connect(gain);
    osc.start(now);
    osc.stop(now + 0.24);

    // Off-beat hi-hat
    if (this.noiseBuffer) {
      const hat = ctx.createBufferSource();
      hat.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.value = 6000;
      const hatGain = ctx.createGain();
      const hatTime = now + 0.3;
      hatGain.gain.setValueAtTime(0.0001, hatTime);
      hatGain.gain.linearRampToValueAtTime(0.18, hatTime + 0.005);
      hatGain.gain.exponentialRampToValueAtTime(0.0001, hatTime + 0.06);
      hat.connect(filter);
      filter.connect(hatGain);
      hatGain.connect(gain);
      hat.start(hatTime);
      hat.stop(hatTime + 0.07);
    }
  }

  private startPulse() {
    if (this.pulseTimer !== null) return;
    this.triggerPulse();
    this.pulseTimer = window.setInterval(() => this.triggerPulse(), 60000 / 78);
  }

  private stopPulse() {
    if (this.pulseTimer !== null) {
      window.clearInterval(this.pulseTimer);
      this.pulseTimer = null;
    }
  }

  private triggerKeyClick() {
    const ctx = this.ctx;
    const gain = this.gains?.keys;
    if (!ctx || !gain || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const source = ctx.createBufferSource();
    source.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 2400;
    filter.Q.value = 1.4;
    const clickGain = ctx.createGain();
    clickGain.gain.setValueAtTime(0.4, now);
    clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);
    source.connect(filter);
    filter.connect(clickGain);
    clickGain.connect(gain);
    source.start(now);
    source.stop(now + 0.04);
  }

  private startKeys() {
    if (this.keyHandler) return;
    this.keyHandler = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const now = performance.now();
      if (now - this.lastKeyTime < 35) return;
      this.lastKeyTime = now;
      this.triggerKeyClick();
    };
    window.addEventListener("keydown", this.keyHandler);
  }

  private stopKeys() {
    if (this.keyHandler) {
      window.removeEventListener("keydown", this.keyHandler);
      this.keyHandler = null;
    }
  }

  apply(settings: SoundscapeSettings) {
    const anyEnabled = Object.values(settings.enabled).some(Boolean);
    if (!anyEnabled) {
      this.stop();
      return;
    }

    try {
      this.init();
    } catch {
      return;
    }
    if (!this.ctx || !this.master || !this.gains) return;
    void this.ctx.resume();

    this.master.gain.value = settings.master;
    (Object.keys(this.gains) as LayerId[]).forEach((layer) => {
      this.gains![layer].gain.value = settings.enabled[layer] ? settings.volume[layer] : 0;
    });

    if (settings.enabled.rain) this.startRain();
    else this.stopRain();

    if (settings.enabled.pulse) this.startPulse();
    else this.stopPulse();

    if (settings.enabled.keys) this.startKeys();
    else this.stopKeys();
  }

  stop() {
    this.stopRain();
    this.stopPulse();
    this.stopKeys();
    if (this.ctx) {
      void this.ctx.suspend();
    }
  }

  dispose() {
    this.stop();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.master = null;
      this.gains = null;
      this.noiseBuffer = null;
    }
  }
}
