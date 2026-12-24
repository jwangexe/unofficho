/** How the snow moves: flakes fall, settle in piles on surfaces, slide down steep slopes, and are pushed by the pointer. No DOM here. */

/** A pile is a row of heights, one for each strip this wide. */
export const COL = 3;
/** How far round the pointer snow is moved, in px. */
const REACH = 24;
const GUST = 60;
/** Height a flake adds to a pile (spread over three strips) for each px of its radius. */
const DEPTH = 3;
const MAX_FLAKES = 900;

/** What the student can change. Each is a multiple of how the snow normally is. */
export interface Tuning {
  /** How many flakes are falling. */
  amount: number;
  fall: number;
  wind: number;
  /** How strongly the pointer moves the snow. */
  touch: number;
  size: number;
  /** How deep it can get. */
  depth: number;
}
/** The range of each slider. */
export const TUNING: Record<keyof Tuning, { min: number; max: number }> = {
  amount: { min: 0, max: 4 },
  fall: { min: 0.2, max: 4 },
  wind: { min: 0, max: 15 },
  touch: { min: 0, max: 4 },
  size: { min: 0.5, max: 3 },
  depth: { min: 0, max: 3 },
};
export const NORMAL: Tuning = { amount: 1, fall: 1, wind: 1, touch: 1, size: 1, depth: 1 };

export interface Flake {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  /** Its own falling speed, which it returns to after a push. */
  fall: number;
  phase: number;
  /** Knocked off a pile: gone once it lands, where the others start again from the top. */
  loose?: boolean;
}

export interface Surface {
  /** Left edge and width; `y` is the top edge, or the top of the circle if it is round. */
  x: number;
  y: number;
  w: number;
  /** The radius of a round surface (Rad's head), whose top `w` wide holds snow. */
  radius?: number;
  /** Or its outline, if it is neither flat nor round (Rad's hat): points from left to right, each [across, down] from the corner. */
  outline?: readonly (readonly [number, number])[];
  /** A stretch that holds no snow, from and to in px across. */
  bare?: readonly [number, number];
  /** The deepest the snow gets. */
  cap: number;
  /** The ground runs the width of the screen, so its snow does not fall off the ends. */
  ground?: boolean;
  h: Float32Array;
}

export const columns = (w: number) => Math.max(1, Math.ceil(w / COL));

/** The bare top of a surface at a strip. */
export function topAt(s: Surface, i: number): number {
  if (s.outline) {
    const x = (i + 0.5) * COL;
    const k = s.outline.findIndex(([at]) => at >= x);
    if (k <= 0) return s.y + s.outline.at(k)![1];
    const [[x0, y0], [x1, y1]] = [s.outline[k - 1]!, s.outline[k]!];
    return s.y + y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);
  }
  if (!s.radius) return s.y;
  const dx = Math.min(s.radius, Math.abs((i + 0.5) * COL - s.w / 2));
  return s.y + s.radius - Math.sqrt(s.radius ** 2 - dx ** 2);
}

export function newFlake(width: number, y: number, rand = Math.random): Flake {
  const r = 1 + rand() * 1.8;
  const fall = 24 + r * 16 + rand() * 14;
  return { x: rand() * (width + 40) - 20, y, r, vx: 0, vy: fall, fall, phase: rand() * Math.PI * 2 };
}

/** Add snow at a strip, up to the surface's cap. */
function add(s: Surface, i: number, amount: number) {
  for (const [at, share] of [
    [i - 1, 0.25],
    [i, 0.5],
    [i + 1, 0.25],
  ] as const) {
    if (at >= 0 && at < s.h.length) s.h[at] = Math.min(s.cap, s.h[at]! + amount * share);
  }
}

/** Let steep snow slide, and fall off the ends of anything but the ground. */
export function settle(s: Surface) {
  const { h } = s;
  // The depth may have just been turned down.
  for (let i = 0; i < h.length; i++) {
    const x = (i + 0.5) * COL;
    h[i] = s.bare && x > s.bare[0] && x < s.bare[1] ? 0 : Math.min(h[i]!, s.cap * 1.5);
  }
  // Snow holds on Rad's round head, and more so on the hat, better than physics would allow.
  const steepest = COL * (s.outline ? 1.35 : s.radius ? 0.9 : 0.45);
  const pass = (i: number, j: number) => {
    const drop = h[i]! - topAt(s, i) - (h[j]! - topAt(s, j)) - steepest;
    if (drop > 0) {
      const moved = Math.min(h[i]!, drop / 2);
      h[i]! -= moved;
      h[j]! += moved;
    }
  };
  for (let i = 0; i < h.length - 1; i++) pass(i, i + 1);
  for (let i = h.length - 1; i > 0; i--) pass(i, i - 1);
  if (!s.ground) for (const end of [0, h.length - 1]) h[end] = Math.min(h[end]!, 1);
}

/** Move the flakes on by `dt` seconds. */
export function step(
  flakes: Flake[],
  surfaces: readonly Surface[],
  width: number,
  height: number,
  time: number,
  dt: number,
  tuning: Tuning = NORMAL,
): Flake[] {
  // A light breeze wavers from side to side; a strong wind mostly blows one way.
  const wind = 9 * tuning.wind * (Math.sin(time / 7) + Math.min(1, Math.max(0, tuning.wind - 1) / 4));
  const ease = Math.min(1, dt * 2.2);
  const out: Flake[] = [];
  for (const f of flakes) {
    f.vx += (wind + Math.sin(time * 1.3 + f.phase) * 12 - f.vx) * ease;
    f.vy += (f.fall * tuning.fall - f.vy) * ease;
    const before = f.y;
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    // Blown off one side, it comes back on the other.
    if (!f.loose && f.x < -20) f.x += width + 40;
    else if (!f.loose && f.x > width + 20) f.x -= width + 40;
    let landed = false;
    if (f.vy > 0) {
      for (const s of surfaces) {
        if (f.x < s.x || f.x >= s.x + s.w) continue;
        const i = Math.min(s.h.length - 1, Math.floor((f.x - s.x) / COL));
        const top = topAt(s, i) - s.h[i]!;
        // A little slack, for a pile that has grown over the flake.
        if (before <= top + 3 && f.y >= top) {
          add(s, i, f.r * DEPTH * tuning.size);
          landed = true;
          break;
        }
      }
    }
    if (!landed && f.y < height + 10) out.push(f);
    else if (!f.loose) out.push(newFlake(width, -5 - Math.random() * 40));
  }
  return out;
}

/** The pointer has moved by (dx, dy) to (x, y): blow falling flakes along, plough the piles it touches, and throw some of the snow up. */
export function push(
  flakes: Flake[],
  surfaces: readonly Surface[],
  x: number,
  y: number,
  dx: number,
  dy: number,
  touch = 1,
  rand = Math.random,
) {
  const speed = Math.hypot(dx, dy) * touch;
  if (!speed) return;
  const force = Math.min(1, speed / 16);
  // Fast flicks throw it further, within reason.
  const throwX = touch * Math.max(-170, Math.min(170, dx * 6));
  const throwY = touch * Math.max(-130, Math.min(80, dy * 6));
  for (const f of flakes) {
    const near = 1 - Math.hypot(f.x - x, f.y - y) / GUST;
    if (near <= 0) continue;
    f.vx += throwX * near * 0.5;
    f.vy += throwY * near * 0.5;
  }
  for (const s of surfaces) {
    if (x < s.x - REACH || x > s.x + s.w + REACH) continue;
    let thrown = 0;
    const ahead = Math.sign(dx) * Math.ceil(REACH / COL);
    const from = Math.max(0, Math.floor((x - REACH - s.x) / COL));
    const to = Math.min(s.h.length - 1, Math.floor((x + REACH - s.x) / COL));
    for (let i = from; i <= to; i++) {
      const h = s.h[i]!;
      if (h < 0.2) continue;
      const cx = s.x + (i + 0.5) * COL;
      const near = 1 - Math.hypot(cx - x, topAt(s, i) - h / 2 - y) / REACH;
      if (near <= 0) continue;
      const moved = h * Math.min(1, near * 1.4) * force;
      s.h[i] = h - moved;
      const j = i + ahead;
      const ploughed = ahead !== 0 && j >= 0 && j < s.h.length ? Math.min(moved * 0.6, s.cap * 1.5 - s.h[j]!) : 0;
      if (ploughed > 0) s.h[j]! += ploughed;
      thrown += moved - Math.max(0, ploughed);
    }
    for (let n = Math.min(14, Math.round(thrown / (DEPTH * 1.6))); n > 0 && flakes.length < MAX_FLAKES; n--) {
      const f = newFlake(0, 0, rand);
      f.x = x + (rand() - 0.5) * REACH * 1.6;
      f.y = Math.min(y, s.y) - 4 - rand() * 8;
      f.vx = throwX * (0.4 + rand() * 0.6) + (rand() - 0.5) * 50;
      f.vy = Math.min(0, throwY) * rand() - 30 - rand() * 60;
      f.loose = true;
      flakes.push(f);
    }
  }
}
