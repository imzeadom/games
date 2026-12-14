import type { GameEvent } from "./simulation";

type Cue = GameEvent["kind"] | "click" | "navigate";
const hz = (note: number) => 440 * 2 ** ((note - 69) / 12);

// Melody digits are scale degrees above the current chord (sixteenth notes).
// Bass digits use the same scale in eighth notes.
type Score = {
  root: number;
  bpm: number;
  chords: number[];
  riffs: string[];
  bass?: string;
  wave?: OscillatorType;
  kicks?: number[];
  scale?: number[];
};
const minor = [0, 2, 3, 5, 7, 8, 10];
const missions: Score[] = [
  {
    root: 40,
    bpm: 134,
    chords: [0, -2, -1, -3, 0, -2, -4, -1],
    riffs: ["0..24..7..6.4...", "..4.2..0..1.....", "0..24..7..9.7...", "4..2..1.0......."],
  },
  {
    root: 42,
    bpm: 142,
    wave: "sawtooth",
    chords: [0, -4, -2, -1, 0, -4, -3, -2],
    riffs: ["..7.4..24..0..2.", "..4.6..7..4..2..", "..7.4..27..9..7.", "6..4..2...0..1.."],
  },
  {
    root: 45,
    bpm: 148,
    chords: [-2, -1, 0, -3, -2, -4, -1, 0],
    riffs: ["7.....6.4..2....", "4..2....0...2...", "7...4..7.9..7...", "4..6..4.2...0..."],
  },
  // Polar night. Bright bell octaves answer a rising motif.
  {
    root: 42,
    bpm: 138,
    wave: "triangle",
    bass: "04020742",
    kicks: [0, 5, 8, 14],
    chords: [0, -4, -2, -1, -3, -2, 0, -1],
    riffs: ["0...2.4.7..9....", "7....42...1..2..", "4..7..9.7..6..4.", "2.....1.0..2..4."],
  },
  // The offbeat gallop follows the mining train through the canyon.
  {
    root: 43,
    bpm: 150,
    scale: [0, 1, 4, 5, 7, 8, 10],
    bass: "00400047",
    kicks: [0, 3, 6, 8, 11, 14],
    chords: [0, 1, 0, -1, -4, 1, -1, 0],
    riffs: ["4.4..24.1..0....", "...24..2..1.0...", "7..6.42.0...1.2.", "1..0....4.2.1.0."],
  },
  // A half-time sonar pulse with long echoes in the submerged ruins.
  {
    root: 40,
    bpm: 126,
    wave: "sine",
    scale: [0, 2, 3, 5, 7, 9, 10],
    bass: "00740247",
    kicks: [0, 6, 11],
    chords: [0, -2, -4, -3, 0, -1, -4, -2],
    riffs: ["..4.7.....2.4...", "0.....1.2..4....", "7..9..7.....6.4.", "..2.4.....1..0.."],
  },
  // Piston rhythm and a repeated low saw lead.
  {
    root: 38,
    bpm: 152,
    wave: "sawtooth",
    scale: [0, 1, 3, 5, 7, 8, 10],
    bass: "07040071",
    kicks: [0, 4, 8, 12, 15],
    chords: [0, 1, 0, -3, -2, 1, -1, -3],
    riffs: ["0.0.1..04...2.1.", "0.0.4..06..4....", "4.4.7..42.2.4..2", "1..1..0.4..2.1.."],
  },
  // Orbital ascent. Long notes above a running arpeggio.
  {
    root: 41,
    bpm: 156,
    bass: "04740247",
    kicks: [0, 4, 7, 10, 12],
    chords: [0, -1, -2, -4, -2, -1, -3, 0],
    riffs: ["4.....7...9..7..", "..6...4.2.....0.", "7....49...7.6...", "4..2..4.7......."],
  },
];
const bossScore: Score = {
  root: 38,
  bpm: 158,
  wave: "sawtooth",
  kicks: [0, 3, 6, 8, 10],
  chords: [0, 0, -2, -3, 0, -4, -2, -1],
  riffs: ["0.0..40.1..2.1..", "0.0..40.4..6.4..", "2.2..72.6..4.2..", "4..2..1.0.4.2.1."],
};
// The opening theme returns in harmonic minor with a second lead and a 16-bar arc.
const finalScore: Score = {
  root: 40,
  bpm: 166,
  wave: "sawtooth",
  scale: [0, 2, 3, 5, 7, 8, 11],
  bass: "00470424",
  kicks: [0, 2, 6, 8, 10, 13, 14],
  chords: [0, -2, -4, -3, 0, -4, -2, -3, -2, 0, -4, -3, -2, -4, -3, -3],
  riffs: [
    "0..24..7..6.4...",
    "2.2.4..7..4.2.1.",
    "0.0.4.0.7..9..7.",
    "4.2.1.0.2..4..6.",
    "7...9..47..6..4.",
    "2..04..27...9...",
    "7.6.4.2.0..2..4.",
    "1.2.4.7.6.4.2.1.",
  ],
};
const scores = [...missions, bossScore, finalScore];

// For noise the pitch envelope sweeps a resonant band instead of an oscillator.
function synth(bus: GainNode, time: number) {
  const ctx = bus.context;
  return (
    wave: OscillatorType | AudioBuffer,
    from: number,
    to: number,
    duration: number,
    volume: number,
    delay = 0,
  ) => {
    const start = time + delay;
    const end = start + duration;
    const gain = ctx.createGain();
    let source: AudioScheduledSourceNode;
    let pitch: AudioParam;
    if (typeof wave === "string") {
      const osc = ctx.createOscillator();
      osc.type = wave;
      osc.connect(gain);
      pitch = osc.frequency;
      source = osc;
    } else {
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      const noise = ctx.createBufferSource();
      noise.buffer = wave;
      noise.connect(filter).connect(gain);
      pitch = filter.frequency;
      source = noise;
    }
    pitch.setValueAtTime(from, start);
    pitch.exponentialRampToValueAtTime(to, end);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.003);
    gain.gain.exponentialRampToValueAtTime(volume * 0.12, start + duration * 0.85);
    gain.gain.linearRampToValueAtTime(0, end);
    gain.connect(bus);
    source.start(start);
    source.stop(end);
  };
}

function playStep(
  id: number,
  tick: number,
  step: number,
  play: ReturnType<typeof synth>,
  noise: AudioBuffer,
) {
  const score = scores[id];
  const { root, chords, riffs, wave = "square", scale = minor, kicks = [0, 6, 8] } = score;
  const bar = Math.floor(tick / 16) % chords.length;
  const beat = tick % 16;
  const boss = score === bossScore || score === finalScore;
  const note = (degree: number) => {
    const n = chords[bar] + degree;
    return hz(root + scale[(n + 7) % 7] + 12 * Math.floor(n / 7));
  };
  if (kicks.includes(beat)) play("sine", 164, 40, 0.15, 0.16);
  if ((id === 5 ? beat === 8 : beat % 8 === 4) || (bar % 8 === 7 && beat > 13)) {
    play(noise, 3400, 800, 0.1, 0.14);
    play("triangle", 212, 120, 0.08, 0.07);
  }
  if (beat % 2 === 0 || (boss && beat % 4 === 3))
    play(noise, 8400, 5700, beat % 4 === 2 ? 0.06 : 0.03, 0.043);
  if (beat % 2 === 0) {
    const bass = note(Number((score.bass ?? "00070407")[beat / 2]));
    play("triangle", bass, bass, step * 1.85, 0.14);
    play("square", bass, bass, step * 1.3, 0.018);
  }
  if (id === 7 || score === finalScore) {
    const arp = note([0, 2, 4, 7, 9, 7, 4, 2][beat % 8]) * 2;
    play("triangle", arp, arp, step * 1.4, 0.047);
  }
  const digit = riffs[(bar % 2) + Math.floor(bar / 4) * 2][beat];
  if (digit !== ".") {
    const lead = note(Number(digit)) * 4;
    if (id === 3) play("sine", lead * 2, lead * 2, step * 3, 0.032);
    if (score === finalScore) {
      const harmony = note(Number(digit) - 2) * 4;
      play("square", harmony, harmony, step * 1.8, 0.019);
    }
    play(wave, lead, lead, step * (id === 5 ? 4 : 2.2), id === 3 || id === 5 ? 0.083 : 0.034);
    play("triangle", lead, lead, step * 2, 0.031, step * (id === 5 ? 5 : 3));
  }
}

export class RaidAudio {
  private context?: AudioContext;
  private master?: GainNode;
  private noise?: AudioBuffer;
  private sound = true;
  private music = true;
  private selected = -1;
  private playing?: { id: number; stop: () => void };
  private last: Partial<Record<Cue, number>> = {};

  unlock() {
    if (typeof AudioContext === "undefined") return;
    if (!this.context) {
      try {
        this.context = new AudioContext({ latencyHint: "interactive" });
      } catch {
        return; // Audio may be unavailable in an embedded browser.
      }
      const ctx = this.context;
      this.master = ctx.createGain();
      this.master.gain.value = this.sound ? 0.7 : 0;
      this.master.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
      this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      this.syncMusic();
    }
    if (this.context.state !== "running") void this.context.resume().catch(() => {});
  }

  configure(sound: boolean, music: boolean) {
    this.sound = sound;
    this.music = music;
    this.master?.gain.setTargetAtTime(sound ? 0.7 : 0, this.master.context.currentTime, 0.006);
    this.syncMusic();
  }

  track(stage: number | null, boss = false) {
    if (stage === null) this.selected = -1;
    else if (!boss) this.selected = stage;
    else this.selected = stage === missions.length - 1 ? missions.length + 1 : missions.length;
    this.syncMusic();
  }

  private syncMusic() {
    const id = this.sound && this.music ? this.selected : -1;
    if (this.playing?.id === id) return;
    this.playing?.stop();
    this.playing = undefined;
    const { master, noise, context } = this;
    if (!master || !noise || !context || !scores[id]) return;
    const bus = context.createGain();
    bus.connect(master);
    const step = 15 / scores[id].bpm;
    let tick = 0;
    let next = context.currentTime + 0.02;
    // Schedule against the audio clock, even if a rendered frame is slow.
    const queue = () => {
      const now = context.currentTime;
      next = Math.max(now, next);
      while (next < now + 0.18) {
        playStep(id, tick++, step, synth(bus, next), noise);
        next += step;
      }
    };
    queue();
    const timer = setInterval(queue, 65);
    this.playing = {
      id,
      stop() {
        clearInterval(timer);
        bus.gain.setTargetAtTime(0, context.currentTime, 0.008);
      },
    };
  }

  cue(event: Cue) {
    if (!this.sound || !this.master || !this.noise) return;
    const now = this.master.context.currentTime;
    // A spread volley can register several hits in the same simulation tick.
    if (now - (this.last[event] ?? -1) < (event === "enemyFire" ? 0.095 : 0.045)) return;
    this.last[event] = now;
    const play = synth(this.master, now);
    const chime = (notes: number[], speed: number) =>
      notes.forEach((n, i) => {
        play("triangle", hz(n), hz(n), speed * 2.3, 0.18, i * speed);
        play("square", hz(n), hz(n), speed * 1.5, 0.042, i * speed);
      });
    switch (event) {
      case "click":
        chime([76, 83], 0.055);
        break;
      case "navigate":
        play("triangle", 523, 700, 0.065, 0.12);
        break;
      case "jump":
        play("triangle", 245, 880, 0.17, 0.21);
        break;
      case "land":
        play("sine", 135, 53, 0.09, 0.16);
        play(this.noise, 1150, 350, 0.08, 0.16);
        break;
      case "dash":
        play(this.noise, 6500, 450, 0.22, 0.25);
        play("triangle", 700, 135, 0.17, 0.12);
        break;
      case "fire":
        play("sawtooth", 420 + Math.random() * 70, 75, 0.062, 0.1);
        play(this.noise, 4300, 680, 0.054, 0.24);
        break;
      case "enemyFire":
        play("square", 315, 95, 0.14, 0.045);
        break;
      case "hit":
        play("triangle", 1420, 525, 0.054, 0.13);
        break;
      case "kill":
      case "strike":
        play(this.noise, 2750, 120, 0.32, 0.42);
        play("sine", 168, 41, 0.26, 0.26);
        if (event === "kill") play("triangle", 680, 1230, 0.08, 0.17, 0.06);
        break;
      case "hurt":
        play("sawtooth", 310, 56, 0.26, 0.2);
        play("square", 225, 76, 0.2, 0.09, 0.06);
        break;
      case "burst":
        play("triangle", 90, 1490, 0.18, 0.24);
        play("sine", 200, 36, 0.6, 0.34, 0.06);
        play(this.noise, 4100, 120, 0.58, 0.43, 0.06);
        break;
      case "pickup":
        chime([79, 86], 0.08);
        break;
      case "checkpoint":
        chime([72, 76, 79, 84], 0.09);
        break;
      case "boss":
        for (const offset of [0, 0.27, 0.54]) play("sawtooth", 145, 330, 0.24, 0.14, offset);
        break;
      case "draw":
        chime([81, 76, 83], 0.12);
        break;
      case "clear":
        chime([64, 71, 76, 80, 83, 80, 88], 0.13);
        break;
      case "fail":
        chime([64, 62, 59, 55, 52], 0.17);
        break;
    }
  }

  dispose() {
    this.playing?.stop();
    this.playing = undefined;
    void this.context?.close().catch(() => {});
    this.context = this.master = this.noise = undefined;
    this.last = {};
  }
}
