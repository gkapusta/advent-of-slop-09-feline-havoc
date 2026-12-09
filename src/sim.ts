// The room, in character cells: x in columns from the middle of the tree, y in rows from the top.
// Things move between cells. Only the drawing is made of characters.
export const ROWS = 40;
export const MIN_COLS = 46;
export const FLOOR = 36;
export const SIT = FLOOR - 3; // the row of the cat's face when it sits

const STAR = 31; // rows above the floor
const STRING = 0.9; // an ornament hangs this far under its branch
const TIP = 0.24; // the tree leans this far (radians) and no further
const SWAY = 4.2; // how fast the tree swings back (radians per second)
const GRAV = 70;

// Half of the visible width in columns, and the width of a cell divided by its height.
export const view = { half: MIN_COLS / 2, a: 0.5 };

export interface Cell {
  lx: number;
  ly: number;
  ch: string;
  col: string;
  light: number;
}

export const HANG = 0;
export const FALL = 1;
export const REST = 2;
export const GONE = 3;

export interface Orn {
  lx: number;
  ly: number;
  glyph: string;
  col: string;
  glass: boolean;
  bell: boolean;
  star: boolean;
  grip: number;
  th: number;
  om: number;
  state: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  cool: number;
  px: number;
  pv: number;
}

export interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ch: string;
  col: string;
  still: boolean;
}

export interface Word {
  s: string;
  x: number;
  y: number;
  age: number;
  col: string;
}

export interface Fx {
  bonk(speed: number): void;
  tink(big: boolean): void;
  bell(): void;
  thud(): void;
  crash(): void;
}

export const tree = { phi: 0, om: 0, fallen: false, lift: 0, cells: [] as Cell[] };
export const cat = { hx: -17, hy: SIT, vx: 0, vy: 0, bx: -17, tx: 0, ty: 0, active: false, ouch: 0 };
export const orns: Orn[] = [];
export const bits: Bit[] = [];
export const words: Word[] = [];
export const stats = { down: 0, total: 0, glass: 0, star: false, shake: 0 };

const rnd = (a: number, b: number): number => a + Math.random() * (b - a);
const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
const pick = (s: string): string => s.charAt(Math.floor(Math.random() * s.length));
function any<T>(a: readonly T[]): T {
  return a[Math.floor(Math.random() * a.length)] as T;
}

// Half the width of the tree at a height above the floor, or -1 where there are no branches.
export function halfWidth(ly: number): number {
  const r = 30 - Math.round(ly);
  if (r < 0 || r > 27) return -1;
  return Math.round(1 + Math.floor(r / 7) * 3.2 + (r % 7) * 1.15);
}

// The tree turns around the foot of its trunk. Where a point of it is in the room:
export function treePoint(lx: number, ly: number): [number, number] {
  const ix = lx * view.a;
  const h = ly + 0.5;
  const c = Math.cos(tree.phi);
  const s = Math.sin(tree.phi);
  // What would go through the floor is squashed flat on it.
  return [(ix * c + h * s) / view.a, Math.min(FLOOR, FLOOR + 0.5 - tree.lift - (h * c - ix * s))];
}

function inTree(x: number, y: number): number {
  const ix = x * view.a;
  const h = FLOOR + 0.5 - tree.lift - y;
  const c = Math.cos(tree.phi);
  const s = Math.sin(tree.phi);
  const lx = (ix * c - h * s) / view.a;
  const ly = ix * s + h * c - 0.5;
  const hw = halfWidth(ly);
  return hw >= 0 && Math.abs(lx) <= hw ? ly : -1;
}

// A leaning tree stands on the edge of its pot, a fallen one lies on its branches.
const CORNERS: [number, number][] = [
  [2, -0.5],
  [8, 24],
  [11, 17],
  [14, 10],
  [18, 3],
];
function lift(): number {
  const s = Math.abs(Math.sin(tree.phi));
  const c = Math.cos(tree.phi);
  let m = 0;
  for (const [lx, ly] of CORNERS) m = Math.max(m, 0.6 * lx * view.a * s - (ly + 0.5) * c);
  return m;
}

const GREENS = ['#1f6b38', '#2a8547', '#34a056', '#23753e'];
const LIGHTS = ['#fff3a8', '#ffb3c7', '#a8e6ff'];
const PAINT = ['#ff4d5a', '#ffd23f', '#4dc3ff', '#ff7ad9', '#f4f4f4', '#b388ff'];
const KINDS = [
  { g: 'o', grip: 1, glass: true, bell: false, n: 12, col: '' },
  { g: 'O', grip: 1.6, glass: true, bell: false, n: 6, col: '' },
  { g: '@', grip: 1.8, glass: true, bell: false, n: 4, col: '' },
  { g: '&', grip: 1.3, glass: false, bell: true, n: 4, col: '#ffc94d' },
  { g: 'J', grip: 0.8, glass: false, bell: false, n: 4, col: '#ff8a8a' },
  { g: '8', grip: 1.4, glass: false, bell: false, n: 2, col: '#f4f4f4' },
];

export function reset(): void {
  tree.phi = 0;
  tree.om = 0;
  tree.fallen = false;
  tree.lift = 0;
  tree.cells = [];
  for (let r = 0; r <= 27; r++) {
    const ly = 30 - r;
    const hw = halfWidth(ly);
    for (let lx = -hw; lx <= hw; lx++) {
      let ch = pick('^^^^^^\'"`;');
      let col = any(GREENS);
      let light = -1;
      if (lx === -hw) ch = '/';
      else if (lx === hw) ch = '\\';
      else if ((lx + r * 2 + 390) % 13 === 0) {
        ch = '~';
        col = '#b8962a';
      } else if (Math.random() < 0.04) {
        ch = '+';
        col = any(LIGHTS);
        light = rnd(0, 6.28);
      }
      tree.cells.push({ lx, ly, ch, col, light });
    }
  }
  for (const ly of [2, 1]) {
    for (let lx = -1; lx <= 1; lx++) tree.cells.push({ lx, ly, ch: lx === 0 ? '#' : '|', col: '#8a5a33', light: -1 });
  }
  for (let lx = -2; lx <= 2; lx++) {
    tree.cells.push({ lx, ly: 0, ch: '\\___/'.charAt(lx + 2), col: '#c8503c', light: -1 });
  }

  orns.length = 0;
  const spots: [number, number][] = [];
  const free = (lx: number, ly: number): boolean =>
    spots.every(([x, y]) => {
      const dy = Math.abs(y - ly);
      return dy > 1 || Math.abs(x - lx) >= (dy === 0 ? 4 : 2);
    });
  const add = (lx: number, ly: number, k: (typeof KINDS)[number], star: boolean): void => {
    const [x, y] = treePoint(lx, ly);
    orns.push({
      lx,
      ly,
      glyph: k.g,
      col: k.col || any(PAINT),
      glass: k.glass,
      bell: k.bell,
      star,
      grip: k.grip,
      th: 0,
      om: 0,
      state: HANG,
      x,
      y,
      vx: 0,
      vy: 0,
      cool: 0,
      px: x,
      pv: 0,
    });
  };
  for (const k of KINDS) {
    for (let i = 0; i < k.n; i++) {
      let lx = 0;
      let ly = 15;
      for (let n = 0; n < 500; n++) {
        ly = 28 - Math.floor(Math.random() * 25);
        const hw = halfWidth(ly) - 1;
        if (Math.random() > (hw + 2) / 19) continue;
        lx = Math.round(rnd(-hw, hw));
        if (free(lx, ly)) break;
      }
      spots.push([lx, ly]);
      add(lx, ly, k, false);
    }
  }
  add(0, STAR, { g: '*', grip: 3, glass: true, bell: false, n: 1, col: '#ffe14d' }, true);

  bits.length = 0;
  words.length = 0;
  stats.down = 0;
  stats.total = orns.length;
  stats.glass = 0;
  stats.star = false;
  stats.shake = 0;
  cat.hx = cat.bx = -Math.min(18, view.half - 5);
  cat.hy = SIT;
  cat.vx = cat.vy = 0;
  cat.ouch = 0;
}

function drop(o: Orn, vx: number, vy: number): void {
  o.state = FALL;
  o.vx = vx;
  o.vy = vy;
  o.cool = 0.4;
  stats.down++;
  if (o.star) stats.star = true;
}

function land(o: Orn, fx: Fx): void {
  o.y = FLOOR;
  if (o.glass) {
    o.state = GONE;
    stats.glass++;
    const n = o.star ? 16 : o.glyph === 'o' ? 5 : 8;
    for (let i = 0; i < n; i++) {
      bits.push({ x: o.x, y: FLOOR - 0.2, vx: rnd(-14, 14), vy: rnd(-20, -5), ch: pick('\'`,.:;"'), col: o.col, still: false });
    }
    words.push({ s: o.star ? 'KRSSH' : any(['tink', 'krsh', 'pling', 'tssk']), x: o.x - 2, y: FLOOR - 2, age: 0, col: o.col });
    fx.tink(o.star || o.glyph !== 'o');
  } else if (o.vy > 9) {
    o.vy *= -0.4;
    o.vx *= 0.6;
    if (o.bell) fx.bell();
    else fx.thud();
  } else {
    o.state = REST;
    o.x = Math.round(o.x);
  }
}

function crash(fx: Fx): void {
  const dir = Math.sign(tree.phi);
  tree.fallen = true;
  tree.om = 0;
  stats.shake = 1;
  for (const o of orns) {
    if (o.state !== HANG) continue;
    const [x, y] = treePoint(o.lx, o.ly);
    o.x = x;
    o.y = y;
    drop(o, dir * rnd(2, 24), rnd(-16, -2));
  }
  const [tx, ty] = treePoint(0, 16);
  words.push({ s: 'T I M B E R', x: clamp(tx - 5, -view.half + 1, view.half - 12), y: ty - 6, age: -0.6, col: '#ffe14d' });
  fx.crash();
}

export function step(dt: number, play: boolean, fx: Fx): void {
  const a = view.a;
  const wall = view.half - 0.5;

  // The cat: the face chases the pointer on a spring that goes soft as the body gets long.
  const len = SIT - cat.hy;
  const lim = view.half - 4;
  let gx = cat.bx;
  let gy = SIT;
  if (cat.active && play) {
    const lean = 3 + len * 0.35;
    const tx = clamp(cat.tx, -lim, lim);
    gx = clamp(tx, cat.bx - lean, cat.bx + lean);
    gy = clamp(cat.ty, 2, SIT);
    if (Math.abs(tx - cat.bx) > 1.5) cat.bx += clamp((tx - cat.bx) * 5, -26, 26) * dt;
  }
  const k = 300 / (1 + len / 5);
  const c = 2 * (0.85 - 0.5 * Math.min(1, len / 31)) * Math.sqrt(k);
  cat.vx += (k * (gx - cat.hx) - c * cat.vx) * dt;
  cat.vy += (k * (gy - cat.hy) - c * cat.vy) * dt;
  // Stretching up takes a moment. Flopping back down is quicker.
  cat.vx = clamp(cat.vx, -60, 60);
  cat.vy = clamp(cat.vy, -16, 32);
  cat.hx += cat.vx * dt;
  cat.hy += cat.vy * dt;
  if (cat.hy > SIT) {
    cat.hy = SIT;
    cat.vy = Math.min(0, cat.vy);
  }
  if (cat.hy < 1.5) {
    cat.hy = 1.5;
    cat.vy = Math.max(0, cat.vy);
  }
  cat.ouch = Math.max(0, cat.ouch - dt);
  stats.shake = Math.max(0, stats.shake - dt * 1.6);

  // The tree: a spring until it leans too far, then it goes.
  if (!tree.fallen) {
    const p = Math.abs(tree.phi);
    if (p < TIP) tree.om += (-SWAY * SWAY * tree.phi - 0.7 * tree.om) * dt;
    else tree.om += Math.sign(tree.phi) * (1.5 + 8 * (p - TIP)) * dt;
    const ly = play ? inTree(cat.hx, cat.hy) : -1;
    if (ly >= 0) {
      tree.om += 0.048 * cat.vx * a * (ly / STAR) * dt;
      cat.vx -= cat.vx * 1.5 * dt;
    }
    tree.phi += tree.om * dt;
    const rest = Math.asin(Math.min(1, ((view.half - 1) * a) / (STAR + 1)));
    if (Math.abs(tree.phi) >= rest) {
      tree.phi = Math.sign(tree.phi) * rest;
      tree.lift = lift();
      crash(fx);
    }
    tree.lift = lift();
  }

  for (const o of orns) {
    o.cool = Math.max(0, o.cool - dt);
    if (o.state === HANG) {
      const [hx, hy] = treePoint(o.lx, o.ly);
      const hv = (hx - o.px) / dt;
      const ha = (hv - o.pv) / dt;
      o.px = hx;
      o.pv = hv;
      if (o.star) {
        o.x = hx;
        o.y = hy;
      } else {
        o.om += (-(GRAV / STRING) * Math.sin(o.th) - 1.4 * o.om - ((ha * a) / STRING) * Math.cos(o.th)) * dt;
        o.om = clamp(o.om, -16, 16);
        o.th += o.om * dt;
        if (Math.abs(o.th) > 1.3) o.grip -= 2 * dt;
        o.x = hx + (STRING * Math.sin(o.th)) / a;
        o.y = hy + STRING * Math.cos(o.th);
      }
      const dx = (o.x - cat.hx) / 5.5;
      const dy = (o.y - cat.hy - 0.5) / 1.8;
      const speed = Math.hypot(cat.vx * a, cat.vy * 0.5);
      if (play && o.cool === 0 && speed > 3 && dx * dx + dy * dy < 1) {
        o.cool = 0.4;
        o.grip -= Math.max(0, speed - 6) / 26;
        o.om += (cat.vx * a * 0.6) / STRING;
        if (!tree.fallen) tree.om += 0.0006 * cat.vx * a * (o.ly / STAR);
        fx.bonk(speed);
        if (o.grip <= 0) drop(o, cat.vx * 0.4 + rnd(-3, 3), Math.min(0, cat.vy * 0.3) - 4);
        cat.vx *= 0.85;
        cat.vy *= 0.85;
      } else if (o.grip <= 0) {
        drop(o, hv + rnd(-2, 2), -1);
      }
    } else if (o.state === FALL) {
      o.vy += GRAV * dt;
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      if (Math.abs(o.x) > wall) {
        o.x = Math.sign(o.x) * wall;
        o.vx *= -0.5;
      }
      // It knocks what it passes on the way down.
      for (const q of orns) {
        if (q.state !== HANG || q.star || q.cool > 0) continue;
        if (Math.abs(q.x - o.x) < 1.3 && Math.abs(q.y - o.y) < 0.8) {
          q.cool = 0.3;
          q.grip -= 0.3;
          q.om += rnd(-5, 5);
          o.vx += rnd(-4, 4);
        }
      }
      // And it can land on the cat.
      if (o.cool === 0 && o.vy > 0 && Math.abs(o.x - cat.hx) < 3.5 && Math.abs(o.y - (cat.hy - 1.3)) < 0.8) {
        o.vy = -o.vy * 0.35 - 6;
        o.vx += (o.x < cat.hx ? -1 : 1) * rnd(5, 10);
        o.cool = 0.3;
        cat.ouch = 0.6;
        fx.bonk(12);
      }
      if (o.y >= FLOOR) land(o, fx);
    }
  }

  for (const b of bits) {
    if (b.still) continue;
    b.vy += GRAV * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (Math.abs(b.x) > wall) {
      b.x = Math.sign(b.x) * wall;
      b.vx *= -0.5;
    }
    if (b.y >= FLOOR) {
      b.y = FLOOR;
      if (b.vy > 12) {
        b.vy *= -0.35;
        b.vx *= 0.6;
      } else {
        b.still = true;
        b.x = Math.round(b.x);
      }
    }
  }

  for (let i = words.length - 1; i >= 0; i--) {
    const w = words[i] as Word;
    w.age += dt;
    if (w.age > 0) w.y -= 2.2 * dt;
    if (w.age > 1.1) words.splice(i, 1);
  }
}
