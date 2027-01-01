import { describe, expect, it } from 'vitest';
import { ballAt, canScoop, crumble, hold, MAX_R, scoop, stack, stepBalls, type Ball } from '@/features/snow/balls';
import { columns, type Flake, type Surface } from '@/features/snow/physics';

const W = 1200;
const ground = (deep = 15): Surface => ({ x: 0, y: 700, w: W, cap: 20, ground: true, h: new Float32Array(columns(W)).fill(deep) });
const ball = (x: number, r: number, y = 700 - r): Ball => ({ x, y, r, vy: 0, angle: 0, on: null });
const total = (s: Surface) => s.h.reduce((a, b) => a + b, 0);
const rest = (balls: Ball[], g: Surface) => {
  for (let i = 0; i < 200; i++) stepBalls(balls, null, g, W, 1 / 60);
};

describe('snowballs', () => {
  it('are scooped from the drift, and not from bare ground or the page above', () => {
    expect(canScoop(ground(), 300, 690)).toBe(true);
    expect(canScoop(ground(), 300, 640)).toBe(false);
    expect(canScoop(ground(0), 300, 695)).toBe(false);
    // The pointer has ploughed a gap on its way there.
    const g = ground();
    g.h.fill(0, 92, 108);
    expect(canScoop(g, 300, 690)).toBe(true);
  });

  it('grow as they roll, and leave a track', () => {
    const g = ground();
    const before = total(g);
    const b = scoop(g, 200);
    const small = b.r;
    for (let x = 200; x <= 320; x += 10) hold([b], b, x, 695, g, W);
    expect(b.r).toBeGreaterThan(small + 10);
    expect(b.angle).toBeGreaterThan(1);
    expect(b.y).toBeCloseTo(700 - b.r);
    expect(total(g)).toBeLessThan(before);
    expect(g.h[90]).toBeLessThan(3);
    for (let x = 320; x <= 1100; x += 10) hold([b], b, x, 695, g, W);
    expect(b.r).toBe(MAX_R);
  });

  it('do not grow in the air, and fall when let go', () => {
    const g = ground();
    const b = ball(300, 20);
    hold([b], b, 600, 300, g, W);
    expect([b.x, b.y, b.r]).toEqual([600, 300, 20]);
    rest([b], g);
    expect(b.y).toBe(680);
  });

  it('stack three high, and no higher', () => {
    const g = ground();
    const balls = [ball(400, 40), ball(410, 30, 400), ball(395, 20, 200)];
    rest(balls, g);
    expect(stack(balls, balls[0]!)).toEqual(balls);
    expect(balls[2]!.x).toBe(balls[0]!.x);
    const fourth = ball(400, 15, 100);
    balls.push(fourth);
    rest(balls, g);
    expect(fourth.on).toBeNull();
    expect(fourth.y).toBe(685);
    expect(Math.abs(fourth.x - balls[0]!.x)).toBeGreaterThan(45);
  });

  it('will not balance a big ball on a small one', () => {
    const balls = [ball(400, 20), ball(402, 40, 400)];
    rest(balls, ground());
    expect(balls[1]!.on).toBeNull();
  });

  it('are carried together by the bottom one, and the head comes off by itself', () => {
    const g = ground();
    const balls = [ball(400, 40), ball(400, 30, 400), ball(400, 20, 200)];
    rest(balls, g);
    const [body, middle, head] = balls as [Ball, Ball, Ball];
    hold(balls, body, 700, 695, g, W);
    expect([middle.x, head.x]).toEqual([700, 700]);
    expect(body.r).toBe(40);
    hold(balls, head, 200, 500, g, W);
    expect(stack(balls, body)).toEqual([body, middle]);
    expect(ballAt(balls, 205, 495)).toBe(head);
  });

  it('stay on the screen, and follow the ground when it moves', () => {
    const g = ground();
    const b = ball(1190, 30);
    hold([b], b, 1500, -50, g, W);
    expect([b.x, b.y]).toEqual([1170, 30]);
    rest([b], g);
    g.y = 650;
    rest([b], g);
    expect(b.y).toBe(620);
  });

  it('break up into loose snow, and drop what was on them', () => {
    const g = ground();
    const balls = [ball(400, 40), ball(400, 30, 400)];
    rest(balls, g);
    const flakes: Flake[] = [];
    crumble(balls, balls[0]!, flakes);
    expect(flakes.length).toBeGreaterThan(20);
    expect(flakes.every((f) => f.loose)).toBe(true);
    rest(balls, g);
    expect(balls).toHaveLength(1);
    expect(balls[0]!.y).toBe(670);
  });
});
