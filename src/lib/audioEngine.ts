export type RadioStationId = 'off' | 'surf' | 'sunset' | 'party';

export interface RadioStationInfo {
  id: RadioStationId;
  label: string;
  freq: string;
}

export const RADIO_STATIONS: RadioStationInfo[] = [
  { id: 'off', label: 'Audio Off', freq: '00.0' },
  { id: 'surf', label: 'Brisa & Olas', freq: '94.2' },
  { id: 'sunset', label: 'Sunset Lounge', freq: '98.8' },
  { id: 'party', label: 'Deck Beat', freq: '104.5' },
];

class AmbientBoatAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseSource: AudioBufferSourceNode | null = null;
  private noiseFilter: BiquadFilterNode | null = null;
  private beatTimer: number | null = null;
  private activeStation: RadioStationId = 'off';

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.16;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private stopNodes(): void {
    if (this.beatTimer !== null) {
      window.clearInterval(this.beatTimer);
      this.beatTimer = null;
    }
    if (this.noiseSource) {
      try {
        this.noiseSource.stop();
        this.noiseSource.disconnect();
      } catch {
        // Ignore already stopped buffer
      }
      this.noiseSource = null;
    }
    if (this.noiseFilter) {
      this.noiseFilter.disconnect();
      this.noiseFilter = null;
    }
  }

  private startOceanSurf(ctx: AudioContext, master: GainNode, level: number): void {
    const sampleRate = ctx.sampleRate;
    const bufferSize = sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.02 * white) / 1.02;
      data[i] = lastOut * 3.2;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.16;
    lfoGain.gain.value = 240;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    const surfGain = ctx.createGain();
    surfGain.gain.value = level;

    noise.connect(filter);
    filter.connect(surfGain);
    surfGain.connect(master);
    noise.start();

    this.noiseSource = noise;
    this.noiseFilter = filter;
  }

  private playChord(ctx: AudioContext, master: GainNode, freqs: number[], durationSec: number, vol: number): void {
    const now = ctx.currentTime;
    freqs.forEach((f) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(vol, now + 0.18);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

      osc.connect(gain);
      gain.connect(master);
      osc.start(now);
      osc.stop(now + durationSec + 0.05);
    });
  }

  private playSoftKick(ctx: AudioContext, master: GainNode, vol: number): void {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(118, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.16);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  public setStation(station: RadioStationId): void {
    this.activeStation = station;
    this.stopNodes();
    if (station === 'off') return;

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    if (station === 'surf') {
      this.startOceanSurf(ctx, this.masterGain, 0.42);
      return;
    }

    if (station === 'sunset') {
      this.startOceanSurf(ctx, this.masterGain, 0.18);
      const chords = [
        [220, 261.63, 329.63, 392], // Am7
        [174.61, 220, 261.63, 329.63], // Fmaj7
        [196, 246.94, 293.66, 392], // G6
        [164.81, 196, 246.94, 329.63], // Em7
      ];
      let step = 0;
      this.playChord(ctx, this.masterGain, chords[0], 2.4, 0.07);
      this.beatTimer = window.setInterval(() => {
        if (!this.ctx || !this.masterGain || this.activeStation !== 'sunset') return;
        step = (step + 1) % chords.length;
        this.playChord(this.ctx, this.masterGain, chords[step], 2.4, 0.07);
      }, 2600);
      return;
    }

    if (station === 'party') {
      this.startOceanSurf(ctx, this.masterGain, 0.1);
      const bassNotes = [110, 110, 130.81, 98];
      let beat = 0;
      this.playSoftKick(ctx, this.masterGain, 0.3);
      this.beatTimer = window.setInterval(() => {
        if (!this.ctx || !this.masterGain || this.activeStation !== 'party') return;
        this.playSoftKick(this.ctx, this.masterGain, 0.28);
        if (beat % 4 === 0) {
          const note = bassNotes[(beat / 4) % bassNotes.length];
          this.playChord(this.ctx, this.masterGain, [note, note * 1.5, note * 2], 1.4, 0.06);
        }
        beat += 1;
      }, 500);
    }
  }

  public stop(): void {
    this.setStation('off');
  }
}

export const boatAudioEngine = new AmbientBoatAudioEngine();
