// Draws the room as monospace characters on a canvas. Standing things sit on the grid, moving things slide over it.
import { FALL, FLOOR, GONE, HANG, MIN_COLS, ROWS, SIT, bits, cat, orns, stats, tree, treePoint, view, words } from './sim';

const FONT = "ui-monospace, 'SF Mono', Menlo, Consolas, 'DejaVu Sans Mono', monospace";
const LINE = 1.12;
const BG = '#0c1022';
const FUR = '#f5a742';
const WOOD = '#8f7a5a';

export interface Shot {
  t: number;
  phase: 'sleep' | 'play' | 'caught' | 'card';
  left: number;
  beam: number | null;
  alarm: boolean;
}

let c: CanvasRenderingContext2D;
let fs = 14;
let cw = 8;
let ch = 16;
let wide = 0;
let high = 0;
let mx = 0;
let top = 0;
let ox = 0;
let oy = 0;

export function fit(cv: HTMLCanvasElement): void {
  const ctx = cv.getContext('2d');
  if (ctx === null) throw new Error('No canvas');
  c = ctx;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  wide = window.innerWidth;
  high = window.innerHeight;
  cv.width = Math.round(wide * dpr);
  cv.height = Math.round(high * dpr);
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.font = `100px ${FONT}`;
  const adv = c.measureText('M').width / 100;
  fs = Math.min(wide / (MIN_COLS * adv), high / (ROWS * LINE));
  cw = fs * adv;
  ch = fs * LINE;
  mx = wide / 2;
  top = Math.max(0, (high - ROWS * ch) / 2);
  view.half = wide / cw / 2;
  view.a = cw / ch;
}

export function toRoom(px: number, py: number): [number, number] {
  return [(px - mx) / cw, (py - top) / ch - 0.5];
}

// x is the middle of the first character.
function text(s: string, x: number, y: number, col: string, alpha = 1): void {
  c.globalAlpha = alpha;
  c.fillStyle = col;
  c.fillText(s, ox + (x - 0.5) * cw, oy + (y + 0.5) * ch);
}

function blank(x: number, y: number, n: number): void {
  c.globalAlpha = 1;
  c.fillStyle = BG;
  c.fillRect(ox + (x - 0.5) * cw, oy + y * ch, n * cw, ch + 0.5);
}

function block(rows: string[], x: number, y: number, col: string): void {
  rows.forEach((r, i) => {
    blank(x, y + i, r.length);
    text(r, x, y + i, col);
  });
}

function room(s: Shot): void {
  const n = Math.ceil(view.half);
  for (let y = 2; y <= FLOOR; y++) {
    for (let x = -n; x <= n; x++) {
      if ((x + 400) % 4 !== (y % 2) * 2) continue;
      let glow = 0;
      if (s.beam !== null) {
        const d = (x - s.beam - (y - 20) * 0.7) / 5;
        glow = Math.exp(-d * d);
      }
      if (glow > 0.08) text(glow > 0.6 ? '+' : ':', x, y, '#ffe9a8', 0.2 + 0.8 * glow);
      else text('.', x, y, '#5d6aa8', 0.38);
    }
  }
  text('='.repeat(2 * n + 1), -n, FLOOR + 1, '#6b4a2e');

  // The window, with snow behind it.
  const wx = -Math.min(Math.floor(view.half) - 1, 42);
  block(
    ['+-----+-----+', '|     |     |', '|     |     |', '+-----+-----+', '|     |     |', '|     |     |', '+-----+-----+'],
    wx,
    4,
    s.beam !== null ? '#ffe9a8' : WOOD,
  );
  for (let i = 0; i < 9; i++) {
    const fy = (s.t * (0.5 + i * 0.06) + i * 1.7) % 5.2;
    if (Math.abs(fy - 2.6) < 0.6) continue;
    const fx = [1, 3, 5, 8, 10, 2, 4, 7, 9][i] ?? 1;
    text('.*\''.charAt(i % 3), wx + fx + Math.sin(s.t * 0.8 + i) * 0.3, 4.4 + fy, '#cfe0ff', 0.8);
  }

  // Wide screens get the rest of the furniture.
  if (view.half >= 46) {
    block(
      ['  .-------.  ', '  |       |  ', '.-|       |-.', '| |_______| |', "| '-------' |", "'-----------'"],
      wx,
      FLOOR - 5,
      '#7d6bb0',
    );
  }
  if (view.half >= 38) {
    const dx = Math.round(Math.min(view.half - 15, 36));
    const lit = s.phase === 'caught' || s.phase === 'card';
    const door = ['.-----------.'];
    for (let y = 15; y <= FLOOR; y++) door.push(y === 26 && !lit ? '|         o |' : '|           |');
    block(door, dx, 14, lit ? '#ffe9a8' : WOOD);
    if (lit) {
      text('!     !', dx + 3, FLOOR - 4, '#ff6b6b');
      text('O     o', dx + 3, FLOOR - 2, '#f0d0a0');
      text('/|\\   /|\\', dx + 2, FLOOR - 1, '#f0d0a0');
      text('/ \\   / \\', dx + 2, FLOOR, '#f0d0a0');
    }
  }

  block([' _\\/_ ', '[__||__]'], -11, FLOOR - 1, '#e0566b');
  block(['.-%-.', '|_|_|'], 5, FLOOR - 1, '#5aa9e6');
}

function fir(s: Shot): void {
  for (const k of tree.cells) {
    const [x, y] = treePoint(k.lx, k.ly);
    if (k.light < 0) text(k.ch, x, y, k.col);
    else {
      const tw = Math.sin(s.t * 3 + k.light);
      text('+', x, y, k.col, 0.55 + 0.4 * tw);
    }
  }
}

function kitty(s: Shot): void {
  const { hx, hy, bx } = cat;
  let px = hx;
  let i = 0;
  for (let y = hy + 2; y < FLOOR - 0.35; y++, i++) {
    const u = (y - hy - 1) / (FLOOR - hy - 1);
    const x = hx + (bx - hx) * u * u * (3 - 2 * u);
    const d = x - px;
    px = x;
    const side = d > 0.45 ? '\\' : d < -0.45 ? '/' : '|';
    blank(x - 2, y, 5);
    text(side + (i % 3 === 1 ? '= =' : '   ') + side, x - 2, y, FUR);
  }
  blank(bx - 3, FLOOR, 7);
  text('(")_(")', bx - 3, FLOOR, FUR);
  const tail = s.phase === 'sleep' ? '__,' : (['_/', '_-', '_~', '_-'][Math.floor(s.t * 5) % 4] ?? '_-');
  text(tail, bx + 4, FLOOR, FUR);

  if (s.phase === 'play' && SIT - hy > 1.2) {
    for (const side of [-1, 1]) {
      const lead = Math.sign(cat.vx) === side && Math.abs(cat.vx) > 10;
      const x = hx + side * (lead ? 6 : 5) - 1;
      const y = hy + (lead ? 0 : 1);
      blank(x, y, 3);
      text('(")', x, y, FUR);
    }
  }

  let eyes = 'o.o';
  if (s.phase === 'sleep') eyes = '-.-';
  else if (cat.ouch > 0) eyes = '>.<';
  else if (s.alarm) eyes = 'O.O';
  const look = s.phase === 'play' ? Math.max(-1, Math.min(1, Math.round(cat.vx / 25))) : 0;
  blank(hx - 2, hy - 1, 5);
  blank(hx - 3, hy, 7);
  blank(hx - 2, hy + 1, 5);
  text('/\\_/\\', hx - 2, hy - 1, FUR);
  text('(     )', hx - 3, hy, FUR);
  text(eyes, hx - 1 + look, hy, '#c8ff7a');
  text('>   <', hx - 2, hy + 1, FUR);
  text('^', hx, hy + 1, '#ff9fb5');
}

function clock(left: number): string {
  const n = Math.max(0, Math.ceil(left));
  return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
}

export function draw(s: Shot): void {
  c.globalAlpha = 1;
  c.fillStyle = BG;
  c.fillRect(0, 0, wide, high);
  const k = stats.shake * stats.shake;
  ox = mx + Math.sin(s.t * 61) * k * 8;
  oy = top + Math.cos(s.t * 53) * k * 6;
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  c.font = `${fs}px ${FONT}`;

  room(s);
  fir(s);

  c.font = `bold ${fs}px ${FONT}`;
  for (const o of orns) {
    if (o.state !== HANG) continue;
    blank(o.x, o.y, 1);
    text(o.glyph, o.x, o.y, o.col);
  }
  c.font = `${fs}px ${FONT}`;

  for (const b of bits) text(b.ch, b.x, b.y, b.col, b.still ? 0.8 : 1);
  kitty(s);

  c.font = `bold ${fs}px ${FONT}`;
  for (const o of orns) {
    if (o.state === HANG || o.state === GONE) continue;
    if (o.state === FALL) blank(o.x, o.y, 1);
    text(o.glyph, o.x, o.y, o.col);
  }
  for (const w of words) {
    if (w.age >= 0) text(w.s, w.x, w.y, w.col, Math.min(1, (1.1 - w.age) * 2.5));
  }
  c.font = `${fs}px ${FONT}`;

  if (s.phase !== 'sleep') {
    const urgent = s.left <= 11 && s.phase === 'play';
    text(`knocked ${String(stats.down).padStart(2, '0')}/${stats.total}`, -21, FLOOR + 2, '#9fb0e8');
    const home = s.phase === 'play' ? `home in ${clock(s.left)}` : 'home';
    text(home, 22 - home.length, FLOOR + 2, urgent ? '#ff6b6b' : '#9fb0e8');
  }
  c.globalAlpha = 1;
}
