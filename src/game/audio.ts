import type { RadioStationId } from './actionSystems';
import { GameSettings } from './types';

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;

  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;

  private rainGain: GainNode | null = null;
  private trafficGain: GainNode | null = null;
  private sirenOsc: OscillatorNode | null = null;
  private sirenGain: GainNode | null = null;

  private muted = false;
  private settings: GameSettings;
  private initialized = false;
  private lastFootstepTime = 0;
  private radioStation: RadioStationId = 'off';
  private radioStep = 0;
  private radioTimer: number | null = null;

  constructor(settings: GameSettings) {
    this.settings = { ...settings };
  }

  public unlock(): void {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      this.ctx = ctx;

      this.masterGain = ctx.createGain();
      this.sfxGain = ctx.createGain();
      this.ambienceGain = ctx.createGain();

      this.sfxGain.connect(this.masterGain);
      this.ambienceGain.connect(this.masterGain);
      this.masterGain.connect(ctx.destination);

      // Continuous engine oscillator
      const engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 55;
      const engineFilter = ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 240;
      const engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      engineOsc.connect(engineFilter);
      engineFilter.connect(engineGain);
      engineGain.connect(this.sfxGain);
      engineOsc.start();
      this.engineOsc = engineOsc;
      this.engineGain = engineGain;

      // Ambient city noise buffer (used for traffic & rain)
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }

      // Traffic / wind ambience
      const trafficSrc = ctx.createBufferSource();
      trafficSrc.buffer = noiseBuffer;
      trafficSrc.loop = true;
      const trafficFilter = ctx.createBiquadFilter();
      trafficFilter.type = 'lowpass';
      trafficFilter.frequency.value = 340;
      const trafficGain = ctx.createGain();
      trafficGain.gain.value = 0.08;
      trafficSrc.connect(trafficFilter);
      trafficFilter.connect(trafficGain);
      trafficGain.connect(this.ambienceGain);
      trafficSrc.start();
      this.trafficGain = trafficGain;

      // Rain hiss
      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = noiseBuffer;
      rainSrc.loop = true;
      const rainFilter = ctx.createBiquadFilter();
      rainFilter.type = 'bandpass';
      rainFilter.frequency.value = 1800;
      const rainGain = ctx.createGain();
      rainGain.gain.value = 0;
      rainSrc.connect(rainFilter);
      rainFilter.connect(rainGain);
      rainGain.connect(this.ambienceGain);
      rainSrc.start();
      this.rainGain = rainGain;

      // Police siren
      const sirenOsc = ctx.createOscillator();
      sirenOsc.type = 'triangle';
      sirenOsc.frequency.value = 650;
      const sirenGain = ctx.createGain();
      sirenGain.gain.value = 0;
      sirenOsc.connect(sirenGain);
      sirenGain.connect(this.sfxGain);
      sirenOsc.start();
      this.sirenOsc = sirenOsc;
      this.sirenGain = sirenGain;

      this.initialized = true;
      this.applyVolumes();
    } catch {
      // AudioContext unavailable in restricted environments
    }
  }

  public updateSettings(settings: GameSettings): void {
    this.settings = { ...settings };
    this.applyVolumes();
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.applyVolumes();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private applyVolumes(): void {
    if (!this.ctx || !this.masterGain || !this.sfxGain || !this.ambienceGain) return;
    const now = this.ctx.currentTime;
    const master = this.muted ? 0 : this.settings.masterVolume;
    this.masterGain.gain.setTargetAtTime(master, now, 0.05);
    this.sfxGain.gain.setTargetAtTime(this.settings.sfxVolume, now, 0.05);
    this.ambienceGain.gain.setTargetAtTime(this.settings.ambienceVolume, now, 0.05);
  }

  public updateLoop(params: {
    active: boolean;
    inVehicle: boolean;
    speedKmh: number;
    isRaining: boolean;
    wantedLevel: number;
    timeSec: number;
  }): void {
    if (!this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;

    if (!params.active) {
      this.engineGain?.gain.setTargetAtTime(0, now, 0.08);
      this.rainGain?.gain.setTargetAtTime(0, now, 0.08);
      this.trafficGain?.gain.setTargetAtTime(0.02, now, 0.08);
      this.sirenGain?.gain.setTargetAtTime(0, now, 0.08);
      return;
    }

    this.trafficGain?.gain.setTargetAtTime(0.075, now, 0.2);
    this.rainGain?.gain.setTargetAtTime(params.isRaining ? 0.14 : 0, now, 0.3);

    if (params.inVehicle && this.engineOsc && this.engineGain) {
      const rpmNorm = Math.min(1, params.speedKmh / 130);
      this.engineOsc.frequency.setTargetAtTime(48 + rpmNorm * 115, now, 0.06);
      this.engineGain.gain.setTargetAtTime(0.06 + rpmNorm * 0.07, now, 0.06);
    } else if (this.engineGain) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.06);
    }

    if (params.wantedLevel > 0 && this.sirenOsc && this.sirenGain) {
      const sweep = 620 + Math.sin(params.timeSec * 5.2) * 230;
      this.sirenOsc.frequency.setTargetAtTime(sweep, now, 0.03);
      this.sirenGain.gain.setTargetAtTime(0.035, now, 0.1);
    } else if (this.sirenGain) {
      this.sirenGain.gain.setTargetAtTime(0, now, 0.1);
    }
  }

  public playHorn(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    for (const freq of [392, 494]) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.09, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.28);
    }
  }

  public playFootstep(sprinting: boolean): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const nowMs = performance.now();
    const interval = sprinting ? 260 : 410;
    if (nowMs - this.lastFootstepTime < interval) return;
    this.lastFootstepTime = nowMs;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(110 + (Math.random() - 0.5) * 18, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.07);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playCollision(impactSpeed: number): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const intensity = Math.min(1, impactSpeed / 25);
    if (intensity < 0.12) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(130, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.18);
    gain.gain.setValueAtTime(0.18 * intensity, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  public playMissionPing(completed: boolean): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = completed ? [523.25, 659.25, 783.99, 1046.5] : [587.33, 880];
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + idx * 0.09;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.27);
    });
  }

  public playHookahBubble(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 6; i++) {
      const t = now + i * 0.085;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const base = 170 + Math.random() * 140;
      osc.frequency.setValueAtTime(base, t);
      osc.frequency.exponentialRampToValueAtTime(base * 1.9, t + 0.065);
      gain.gain.setValueAtTime(0.055, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.085);
    }
  }

  public playTrainWhistle(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    for (const freq of [330, 415, 523]) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.96, now + 1.15);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.075, now + 0.12);
      gain.gain.setValueAtTime(0.07, now + 0.85);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.25);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 1.3);
    }
  }

  public playCowMoo(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.linearRampToValueAtTime(118, now + 0.72);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.07, now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.82);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.86);
  }

  public playTempleBell(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    for (const [freq, amp] of [
      [528, 0.085],
      [1056, 0.045],
      [1584, 0.02],
    ]) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(amp, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 1.65);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 1.7);
    }
  }

  public playHorseNeigh(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.42);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.045, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.48);
  }

  public playFoodEat(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    for (const idx of [0, 1, 2]) {
      const t = now + idx * 0.11;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(240 + idx * 45, t);
      osc.frequency.exponentialRampToValueAtTime(110, t + 0.06);
      gain.gain.setValueAtTime(0.055, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.08);
    }
  }

  public setRadioStation(station: RadioStationId): void {
    this.radioStation = station;
    if (this.radioTimer !== null) {
      window.clearInterval(this.radioTimer);
      this.radioTimer = null;
    }
    if (station === 'off' || !this.ctx || !this.ambienceGain) return;
    this.radioStep = 0;
    const stepMs = station === 'drill' ? 210 : station === 'phonk' ? 185 : 300;
    this.radioTimer = window.setInterval(() => {
      if (!this.ctx || !this.ambienceGain || this.muted || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const s = this.radioStep % 8;
      this.radioStep++;

      // Sub kick / dhol thump
      if (
        (this.radioStation === 'drill' && (s === 0 || s === 3 || s === 6)) ||
        (this.radioStation === 'phonk' && (s === 0 || s === 2 || s === 4 || s === 6)) ||
        (this.radioStation === 'lofi' && (s === 0 || s === 5))
      ) {
        const kick = this.ctx.createOscillator();
        const kg = this.ctx.createGain();
        kick.type = 'sine';
        kick.frequency.setValueAtTime(this.radioStation === 'lofi' ? 92 : 128, now);
        kick.frequency.exponentialRampToValueAtTime(38, now + 0.14);
        kg.gain.setValueAtTime(this.radioStation === 'lofi' ? 0.08 : 0.13, now);
        kg.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        kick.connect(kg);
        kg.connect(this.ambienceGain);
        kick.start(now);
        kick.stop(now + 0.18);
      }

      // Melody / bassline groove (minor Indian-flavored scale)
      const notes =
        this.radioStation === 'drill'
          ? [110, 0, 130.8, 123.5, 110, 0, 98, 123.5]
          : this.radioStation === 'phonk'
            ? [146.8, 174.6, 146.8, 220, 196, 174.6, 164.8, 146.8]
            : [220, 0, 261.6, 0, 293.7, 0, 246.9, 0];
      const freq = notes[s];
      if (freq > 0) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = this.radioStation === 'lofi' ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        g.gain.setValueAtTime(this.radioStation === 'lofi' ? 0.032 : 0.04, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.connect(g);
        g.connect(this.ambienceGain);
        osc.start(now);
        osc.stop(now + 0.2);
      }
    }, stepMs);
  }

  public playWeaponFire(kind: 'fists' | 'lathi' | 'pistol' | 'rifle'): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    if (kind === 'fists' || kind === 'lathi') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(kind === 'lathi' ? 220 : 150, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.11);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.14);
      return;
    }
    osc.type = kind === 'rifle' ? 'sawtooth' : 'square';
    osc.frequency.setValueAtTime(kind === 'rifle' ? 280 : 360, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.09);
    gain.gain.setValueAtTime(kind === 'rifle' ? 0.11 : 0.13, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playHitConfirm(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1180, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.06);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playCashPickup(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    for (const [idx, freq] of [880, 1320].entries()) {
      const t = now + idx * 0.06;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.18);
    }
  }

  public dispose(): void {
    if (this.radioTimer !== null) {
      window.clearInterval(this.radioTimer);
      this.radioTimer = null;
    }
    try {
      this.engineOsc?.stop();
      this.sirenOsc?.stop();
      void this.ctx?.close();
    } catch {
      // Ignore
    }
    this.initialized = false;
  }
}
