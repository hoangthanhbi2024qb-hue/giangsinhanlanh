// Synthesized festive music-box & warm pad engine using Web Audio API.
// Zero external audio assets required — works reliably offline and on Vercel.

interface NoteEvent {
  freq: number;
  duration: number;
  delay: number;
}

const NOTE_FREQ: Record<string, number> = {
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
  A5: 880.0,
};

// Gentle festive carol sequence (~16 seconds per loop)
const MELODY_SEQUENCE: Array<[keyof typeof NOTE_FREQ | 'REST', number]> = [
  ['G4', 0.5],
  ['C5', 0.5],
  ['C5', 0.25],
  ['D5', 0.25],
  ['C5', 0.25],
  ['B4', 0.25],
  ['A4', 0.5],
  ['A4', 0.5],
  ['A4', 0.5],
  ['D5', 0.5],
  ['D5', 0.25],
  ['E5', 0.25],
  ['D5', 0.25],
  ['C5', 0.25],
  ['B4', 0.5],
  ['G4', 0.5],
  ['G4', 0.5],
  ['E5', 0.5],
  ['E5', 0.25],
  ['F5', 0.25],
  ['E5', 0.25],
  ['D5', 0.25],
  ['C5', 0.5],
  ['A4', 0.5],
  ['G4', 0.25],
  ['G4', 0.25],
  ['A4', 0.5],
  ['D5', 0.5],
  ['B4', 0.5],
  ['C5', 1.0],
  ['REST', 0.5],
  ['G4', 0.75],
  ['A4', 0.25],
  ['G4', 0.5],
  ['E4', 1.0],
  ['G4', 0.75],
  ['A4', 0.25],
  ['G4', 0.5],
  ['E4', 1.0],
  ['D5', 1.0],
  ['D5', 0.5],
  ['B4', 1.25],
  ['C5', 1.0],
  ['C5', 0.5],
  ['G4', 1.25],
  ['REST', 0.75],
];

function buildEvents(): { events: NoteEvent[]; totalDurationSec: number } {
  const events: NoteEvent[] = [];
  let cursor = 0;
  const tempoScale = 0.88;
  for (const [note, beats] of MELODY_SEQUENCE) {
    const dur = beats * tempoScale;
    if (note !== 'REST') {
      events.push({
        freq: NOTE_FREQ[note],
        duration: dur,
        delay: cursor,
      });
    }
    cursor += dur;
  }
  return { events, totalDurationSec: cursor };
}

class ChristmasMusicEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private loopTimer: number | null = null;
  private isPlaying = false;
  private isMuted = false;
  private sequence = buildEvents();

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isMuted ? 0 : 0.22;
      this.masterGain.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  private scheduleNote(freq: number, startTime: number, duration: number) {
    if (!this.ctx || !this.masterGain) return;

    // Primary celesta / music box chime
    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, startTime);

    const overtoneGain = this.ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.12, startTime);
    overtoneGain.gain.exponentialRampToValueAtTime(0.001, startTime + Math.min(duration * 0.8, 0.5));

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(0.28, startTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + Math.max(duration * 1.4, 0.65));

    osc.connect(gain);
    overtone.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(this.masterGain);

    osc.start(startTime);
    overtone.start(startTime);
    osc.stop(startTime + Math.max(duration * 1.45, 0.7));
    overtone.stop(startTime + Math.max(duration * 1.45, 0.7));
  }

  private scheduleLoop() {
    if (!this.isPlaying || !this.ctx) return;
    const now = this.ctx.currentTime + 0.05;
    for (const ev of this.sequence.events) {
      this.scheduleNote(ev.freq, now + ev.delay, ev.duration);
    }
    this.loopTimer = window.setTimeout(() => {
      this.scheduleLoop();
    }, this.sequence.totalDurationSec * 1000);
  }

  public async start(): Promise<boolean> {
    const ctx = this.ensureContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        return false;
      }
    }
    if (this.isPlaying) return true;
    this.isPlaying = true;
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.isMuted ? 0 : 0.22, ctx.currentTime, 0.08);
    }
    this.scheduleLoop();
    return true;
  }

  public pause() {
    this.isPlaying = false;
    if (this.loopTimer !== null) {
      window.clearTimeout(this.loopTimer);
      this.loopTimer = null;
    }
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  public async resume(): Promise<boolean> {
    if (this.isPlaying) return true;
    return this.start();
  }

  public restart() {
    if (this.loopTimer !== null) {
      window.clearTimeout(this.loopTimer);
      this.loopTimer = null;
    }
    this.isPlaying = false;
    void this.start();
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.22, this.ctx.currentTime, 0.06);
    }
  }
}

export const christmasMusic = new ChristmasMusicEngine();
