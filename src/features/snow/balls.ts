/** Snowballs: rolled from the snow on the ground, lifted, and stacked into a snowman. No DOM here. */
import { COL, newFlake, type Flake, type Surface } from './physics';

/** Smaller than this when let go, and it falls apart. */
export const MIN_R = 9;
export const MAX_R = 46;
export const MAX_BALLS = 12;
/** A snowman has a body, a middle and a head. */
export const TALLEST = 3;
/** How much ball the snow makes: more than there really is, so that one roll is enough. */
const PACK = 3;
const GRAVITY = 1500;
/** How far a ball sits into the one under it, as a share of both their sizes. */
const SQUASH = 0.86;

export interface Ball {
  x: number;
  y: number;
  r: number;
  vy: number;
  /** How far it has rolled, in radians. */
  angle: number;
  /** The ball it is stacked on. */
  on: Ball | null;
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const above = (balls: readonly Ball[], ball: Ball) => balls.find((b) => b.on === ball);

/** A ball and those on top of it, from the bottom up. */
export function stack(balls: readonly Ball[], ball: Ball): Ball[] {
  const out = [ball];
  for (let b = above(balls, ball); b; b = above(balls, b)) out.push(b);
  return out;
}

const under = (ball: Ball): number => (ball.on ? 1 + under(ball.on) : 0);

/** Put the balls on top back where they belong after the one under them has moved. */
function carry(balls: readonly Ball[], ball: Ball) {
  for (const b of stack(balls, ball).slice(1)) {
    b.x = b.on!.x;
    b.y = b.on!.y - (b.on!.r + b.r) * SQUASH;
  }
}

/** The ball at a point: the nearest to the front, if several are. */
export const ballAt = (balls: readonly Ball[], x: number, y: number) => balls.findLast((b) => Math.hypot(b.x - x, b.y - y) <= b.r);

/** Take up the snow between two points on the ground. */
function gather(ball: Ball, ground: Surface, from: number, to: number) {
  const at = (x: number) => clamp(Math.floor((x - ground.x) / COL), 0, ground.h.length - 1);
  let taken = 0;
  for (let i = at(from); i <= at(to) && ball.r < MAX_R; i++) {
    const h = ground.h[i]! * 0.85;
    ground.h[i]! -= h;
    taken += h * COL;
  }
  ball.r = Math.min(MAX_R, Math.sqrt(ball.r ** 2 + (taken * PACK) / Math.PI));
}

/** Whether there is snow to scoop up here. The pointer has just ploughed through it, so some way to each side counts. */
export function canScoop(ground: Surface, x: number, y: number): boolean {
  const i = Math.floor((x - ground.x) / COL);
  const near = ground.h.subarray(Math.max(0, i - 20), Math.max(0, i + 21));
  return y <= ground.y + 2 && y >= ground.y - Math.max(18, (ground.h[i] ?? 0) + 8) && near.reduce((a, b) => a + b, 0) > 8;
}

export function scoop(ground: Surface, x: number): Ball {
  const ball: Ball = { x, y: ground.y, r: 4, vy: 0, angle: 0, on: null };
  gather(ball, ground, x - 6, x + 6);
  ball.y = ground.y - ball.r;
  return ball;
}

/** Move a held ball, and any on top of it. Along the ground it rolls, and grows. */
export function hold(balls: readonly Ball[], ball: Ball, x: number, y: number, ground: Surface, width: number) {
  ball.on = null;
  ball.vy = 0;
  const before = ball.x;
  ball.x = clamp(x, ball.r, width - ball.r);
  if (y >= ground.y - ball.r - 4) {
    ball.angle += (ball.x - before) / ball.r;
    const reach = ball.r * 0.7;
    // A snowman is carried along, but does not roll.
    if (!above(balls, ball)) gather(ball, ground, Math.min(before, ball.x) - reach, Math.max(before, ball.x) + reach);
  }
  ball.y = clamp(y, ball.r, ground.y - ball.r);
  carry(balls, ball);
}

/** Let the balls nobody is holding fall, land on each other, and move apart on the ground. */
export function stepBalls(balls: readonly Ball[], held: Ball | null, ground: Surface, width: number, dt: number) {
  const loose = balls.filter((b) => !b.on && b !== held);
  for (const b of loose) {
    const before = b.y;
    b.vy += GRAVITY * dt;
    b.y += b.vy * dt;
    const mine = stack(balls, b);
    for (const o of balls) {
      if (mine.includes(o) || above(balls, o) || (held && stack(balls, held).includes(o))) continue;
      const rest = o.y - (o.r + b.r) * SQUASH;
      // Let go a little too low or to one side still counts.
      const lands = Math.abs(b.x - o.x) < o.r * 0.75 && before <= rest + o.r * 0.8 && b.y >= rest;
      if (!lands || b.r > o.r * 1.2 || under(o) + 1 + mine.length > TALLEST) continue;
      b.on = o;
      b.vy = 0;
      break;
    }
    if (!b.on && b.y >= ground.y - b.r) {
      b.y = ground.y - b.r;
      b.vy = 0;
    }
  }
  const apart = loose.filter((b) => !b.on);
  for (const [i, a] of apart.entries())
    for (const b of apart.slice(i + 1)) {
      const overlap = (a.r + b.r) * 0.98 - Math.hypot(a.x - b.x, a.y - b.y);
      if (overlap <= 0) continue;
      const shift = Math.min(overlap / 2, 260 * dt) * (a.x <= b.x ? 1 : -1);
      for (const [ball, by] of [
        [a, -shift],
        [b, shift],
      ] as const) {
        ball.x += by;
        ball.angle += by / ball.r;
      }
    }
  for (const b of apart) b.x = clamp(b.x, b.r, width - b.r);
  // Those on a held ball too: it may have been lifted since.
  for (const b of balls) if (!b.on) carry(balls, b);
}

/** Break a ball up into loose snow. Any on top of it fall. */
export function crumble(balls: Ball[], ball: Ball, flakes: Flake[], rand = Math.random) {
  for (const b of balls) if (b.on === ball) b.on = null;
  balls.splice(balls.indexOf(ball), 1);
  for (let n = Math.ceil((ball.r * ball.r) / 30); n > 0; n--) {
    const f = newFlake(0, 0, rand);
    const turn = rand() * Math.PI * 2;
    const out = Math.sqrt(rand()) * ball.r;
    f.x = ball.x + Math.cos(turn) * out;
    f.y = ball.y + Math.sin(turn) * out - 4;
    f.vx = Math.cos(turn) * 60;
    f.vy = -30 - rand() * 50;
    f.loose = true;
    flakes.push(f);
  }
}
