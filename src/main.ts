import './style.css';
import { draw, fit, toRoom, type Shot } from './render';
import { SIT, cat, reset, stats, step, tree, view, words } from './sim';
import * as sound from './sound';

function el<T extends HTMLElement>(id: string): T {
  const e = document.getElementById(id);
  if (e === null) throw new Error(`Missing #${id}`);
  return e as T;
}

const cv = el<HTMLCanvasElement>('room');
const card = el<HTMLDivElement>('card');
const note = el<HTMLPreElement>('note');
const go = el<HTMLButtonElement>('go');
const mute = el<HTMLButtonElement>('sound');

const params = new URLSearchParams(location.search);
const SECS = Math.min(300, Math.max(8, Number(params.get('secs')) || 60));
const STEP = 1 / 120;

let phase: Shot['phase'] = 'sleep';
let left = SECS;
let spare = 0;
let t = 0;
let last = performance.now();
let acc = 0;
let aimed = false;
let pressed = false;
let since = 0; // seconds in the current phase
let cue = 0; // how far the homecoming has got
let doneAt = -1;

const fx = { bonk: sound.bonk, tink: sound.tink, bell: sound.bell, thud: sound.thud, crash: sound.crash };

function show(text: string, button: string): void {
  note.textContent = text;
  go.textContent = button;
  card.hidden = false;
  go.focus({ preventScroll: true });
}

function start(): void {
  sound.wake();
  if (phase !== 'sleep') reset();
  phase = 'play';
  left = SECS;
  spare = 0;
  since = 0;
  cue = 0;
  doneAt = -1;
  aimed = false;
  card.hidden = true;
  document.body.classList.remove('lit');
  sound.meow(false);
}

function caught(): void {
  phase = 'caught';
  since = 0;
  left = 0;
  document.body.classList.add('lit');
  words.push({ s: '?', x: cat.bx, y: SIT - 3, age: -0.5, col: '#c8ff7a' });
  sound.meow(true);
}

function report(): void {
  phase = 'card';
  const all = stats.down === stats.total;
  let alibi = 'Gravity did that. Not me.';
  if (stats.down === 0) alibi = 'I was asleep the whole time.';
  else if (tree.fallen) alibi = 'The tree started it.';
  else if (all) alibi = 'I regret nothing.';
  else if (stats.star) alibi = 'The star was looking at me.';
  else if (stats.down * 2 >= stats.total) alibi = 'It was like this when I got here.';
  const row = (k: string, v: string): string => `${k} ${'.'.repeat(Math.max(2, 26 - k.length - v.length))} ${v}`;
  const lines = [
    'THE HUMANS ARE HOME.',
    '',
    row('knocked off', `${stats.down} / ${stats.total}`),
    row('glass on the floor', String(stats.glass)),
    row('star', stats.star ? 'down' : 'still up'),
    row('tree', tree.fallen ? 'down' : 'standing'),
  ];
  if (spare > 0) lines.push(row('time to spare', `${Math.floor(spare)} s`));
  lines.push('', `"${alibi}"`);
  show(lines.join('\n'), '[ again ]');
}

function homecoming(): void {
  if (cue === 0 && left <= 11) {
    cue = 1;
    sound.car();
  }
  if (cue <= 1 && left <= 4) {
    cue = 2;
    sound.keys();
    words.push({ s: '*jingle*', x: Math.min(view.half - 10, 30), y: 24, age: 0, col: '#ffe9a8' });
  }
  if (cue === 2 && left <= 1.2) {
    cue = 3;
    sound.click();
    words.push({ s: '*click*', x: Math.min(view.half - 9, 31), y: 22, age: 0, col: '#ffe9a8' });
  }
  // Nothing left to knock off: the humans turn up early.
  if (stats.down === stats.total) {
    if (doneAt < 0) doneAt = since;
    if (since - doneAt > 2 && left > 4.2) {
      spare = left - 4.2;
      left = 4.2;
    }
  }
}

function frame(now: number): void {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  t += dt;
  since += dt;
  if (phase === 'play') {
    left -= dt;
    homecoming();
    if (left <= 0) caught();
  } else if (phase === 'caught' && since > 1.7) {
    report();
  } else if (phase === 'sleep' && Math.floor(since / 1.4) !== Math.floor((since - dt) / 1.4)) {
    words.push({ s: 'z', x: cat.hx + 3 + Math.random() * 2, y: cat.hy - 2, age: 0, col: '#9fb0e8' });
  }
  cat.active = aimed && phase === 'play';
  acc += dt;
  while (acc >= STEP) {
    step(STEP, phase === 'play', fx);
    acc -= STEP;
  }
  const beam = phase === 'play' && left <= 11 && left > 8 ? -view.half - 16 + ((11 - left) / 3) * (2 * view.half + 32) : null;
  draw({ t, phase, left, beam, alarm: phase === 'play' && left <= 11 });
  requestAnimationFrame(frame);
}

function aim(e: PointerEvent): void {
  const [x, y] = toRoom(e.clientX, e.clientY);
  cat.tx = x;
  cat.ty = y - (e.pointerType === 'touch' ? 3 : 0); // keep the face clear of the finger
  aimed = true;
}

window.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'touch' || pressed) aim(e);
});
cv.addEventListener('pointerdown', (e) => {
  pressed = true;
  aim(e);
});
for (const type of ['pointerup', 'pointercancel'] as const) {
  window.addEventListener(type, (e) => {
    pressed = false;
    if (e.pointerType === 'touch') aimed = false;
  });
}

go.addEventListener('click', start);
mute.addEventListener('click', () => {
  const on = mute.getAttribute('aria-pressed') !== 'true';
  mute.setAttribute('aria-pressed', String(on));
  mute.textContent = on ? '[sound on]' : '[sound off]';
  sound.setOn(on);
});
window.addEventListener('resize', () => fit(cv));

fit(cv);
reset();
show('the humans are out until 18:00.\nyou are the cat.\n\nstretch up. swat fast.', '[ wake up ]');
requestAnimationFrame(frame);

// For tests: read the state, point the cat somewhere.
Object.assign(window, {
  __havoc: {
    state: () => ({
      phase,
      left: Math.round(left * 10) / 10,
      down: stats.down,
      total: stats.total,
      glass: stats.glass,
      star: stats.star,
      phi: Math.round(tree.phi * 1000) / 1000,
      fallen: tree.fallen,
      head: [Math.round(cat.hx * 10) / 10, Math.round(cat.hy * 10) / 10],
      half: Math.round(view.half * 10) / 10,
    }),
    aim: (x: number, y: number) => {
      cat.tx = x;
      cat.ty = y;
      aimed = true;
    },
  },
});
