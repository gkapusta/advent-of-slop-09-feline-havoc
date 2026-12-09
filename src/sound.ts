// Every sound is made here from oscillators and noise. No audio files.
let on = true;
let ac: AudioContext | null = null;
let hiss: AudioBuffer | null = null;
let lastBonk = 0;

export function setOn(v: boolean): void {
  on = v;
}

// Call from a click, so the browser lets the page make sound.
export function wake(): void {
  if (ac === null) {
    try {
      ac = new AudioContext();
      hiss = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = hiss.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch {
      ac = null;
    }
  }
  void ac?.resume();
}

function tone(freq: number, to: number, at: number, len: number, type: OscillatorType, vol: number): void {
  if (!on || ac === null) return;
  const t = ac.currentTime + at;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(ac.destination);
  o.start(t);
  o.stop(t + len + 0.05);
}

function noise(at: number, len: number, vol: number, type: BiquadFilterType, from: number, to: number): void {
  if (!on || ac === null || hiss === null) return;
  const t = ac.currentTime + at;
  const s = ac.createBufferSource();
  const f = ac.createBiquadFilter();
  const g = ac.createGain();
  s.buffer = hiss;
  s.loop = true;
  f.type = type;
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.02, len / 4));
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(f).connect(g).connect(ac.destination);
  s.start(t);
  s.stop(t + len + 0.05);
}

export function bonk(speed: number): void {
  if (ac === null || ac.currentTime - lastBonk < 0.05) return;
  lastBonk = ac.currentTime;
  tone(150 + speed * 5, 80, 0, 0.09, 'sine', Math.min(0.22, 0.06 + speed * 0.006));
}

export function tink(big: boolean): void {
  noise(0, big ? 0.22 : 0.12, 0.1, 'highpass', 5200, 7000);
  const n = big ? 7 : 4;
  for (let i = 0; i < n; i++) {
    const f = 2400 + Math.random() * 4200;
    tone(f, f * 0.97, i * 0.025 + Math.random() * 0.02, 0.1 + Math.random() * 0.22, 'sine', 0.05);
  }
}

export function bell(): void {
  tone(1318, 1310, 0, 0.7, 'sine', 0.08);
  tone(1976, 1970, 0, 0.5, 'sine', 0.04);
  tone(2637, 2630, 0, 0.3, 'sine', 0.03);
}

export function thud(): void {
  tone(170, 70, 0, 0.11, 'triangle', 0.16);
}

export function crash(): void {
  noise(0, 0.9, 0.35, 'lowpass', 1400, 120);
  tone(90, 40, 0, 0.5, 'sine', 0.3);
  for (let i = 0; i < 5; i++) tone(700 + i * 310, 500 + i * 300, 0.05 + i * 0.07, 0.3, 'triangle', 0.04);
}

export function meow(ask: boolean): void {
  if (!on || ac === null) return;
  const t = ac.currentTime;
  const o = ac.createOscillator();
  const f = ac.createBiquadFilter();
  const g = ac.createGain();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(480, t);
  o.frequency.linearRampToValueAtTime(760, t + 0.16);
  o.frequency.linearRampToValueAtTime(ask ? 900 : 430, t + 0.5);
  f.type = 'bandpass';
  f.Q.value = 4;
  f.frequency.setValueAtTime(900, t);
  f.frequency.linearRampToValueAtTime(2200, t + 0.2);
  f.frequency.linearRampToValueAtTime(1100, t + 0.5);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.25, t + 0.06);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.52);
  o.connect(f).connect(g).connect(ac.destination);
  o.start(t);
  o.stop(t + 0.6);
}

export function car(): void {
  noise(0, 3.2, 0.16, 'lowpass', 90, 260);
}

export function keys(): void {
  for (let i = 0; i < 7; i++) {
    const f = 3000 + Math.random() * 2600;
    tone(f, f, i * 0.09 + Math.random() * 0.03, 0.09, 'triangle', 0.04);
  }
}

export function click(): void {
  noise(0, 0.05, 0.25, 'bandpass', 1800, 900);
  tone(120, 70, 0.03, 0.08, 'sine', 0.2);
}
