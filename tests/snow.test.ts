import { describe, expect, it } from 'vitest';
import { columns, newFlake, push, settle, step, type Flake, type Surface } from '@/features/snow/physics';
import { christmas, snowSeason } from '@/features/snow/store';

const surface = (over: Partial<Surface> = {}): Surface => ({ x: 0, y: 100, w: 90, cap: 6, h: new Float32Array(columns(90)), ...over });
const total = (s: Surface) => s.h.reduce((a, b) => a + b, 0);
const flakeAt = (x: number, y: number): Flake => ({ ...newFlake(90, y, () => 0.5), x });

describe('snow', () => {
  it('settles where it lands, never deeper than the cap', () => {
    const s = surface();
    for (let i = 0; i < 200; i++) {
      step([flakeAt(45, 100 - s.h[15]! - 0.1)], [s], 90, 400, 0, 0.05);
      settle(s);
    }
    expect(total(s)).toBeGreaterThan(20);
    expect(Math.max(...s.h)).toBeLessThanOrEqual(6);
    expect(s.h[15]).toBeGreaterThan(s.h[1]!);
  });

  it('misses a surface it is not above, and starts again from the top', () => {
    const s = surface({ x: 200 });
    const [f] = step([flakeAt(45, 409)], [s], 90, 400, 0, 0.05);
    expect(total(s)).toBe(0);
    expect(f!.y).toBeLessThan(0);
  });

  it('slides off the steep sides of a round head but stays on top', () => {
    const w = 90;
    const s = surface({ radius: 56, w, cap: 14, h: new Float32Array(columns(w)).fill(6) });
    for (let i = 0; i < 300; i++) settle(s);
    expect(s.h[15]).toBeGreaterThan(3);
    expect(s.h[0]).toBeLessThanOrEqual(1);
  });

  it('is ploughed the way the pointer moves, and thrown up as loose flakes that land once', () => {
    const s = surface({ w: 300, h: new Float32Array(columns(300)).fill(5), ground: true, cap: 20 });
    const flakes: Flake[] = [];
    push(flakes, [s], 150, 97, 20, 0);
    expect(s.h[50]).toBeLessThan(1);
    expect(s.h[58]).toBeGreaterThan(5);
    expect(s.h[42]).toBeLessThanOrEqual(5);
    expect(flakes.length).toBeGreaterThan(0);
    expect(flakes.every((f) => f.loose)).toBe(true);
    let left = flakes;
    for (let t = 0; t < 400; t++) left = step(left, [s], 300, 400, 0, 0.05);
    expect(left).toEqual([]);
  });

  it('is left alone by a pointer that is far away', () => {
    const s = surface({ h: new Float32Array(columns(90)).fill(5) });
    push([], [s], 45, 20, 20, 0);
    expect(total(s)).toBe(150);
  });

  it('falls from 1 December to 6 January, with the card from 18 to 26 December', () => {
    const on = (f: (d: Date) => boolean, m: number, d: number) => f(new Date(2026, m - 1, d, 12));
    expect([on(snowSeason, 11, 30), on(snowSeason, 12, 1), on(snowSeason, 1, 6), on(snowSeason, 1, 7)]).toEqual([false, true, true, false]);
    expect([on(christmas, 12, 17), on(christmas, 12, 18), on(christmas, 12, 26), on(christmas, 12, 27)]).toEqual([
      false,
      true,
      true,
      false,
    ]);
  });
});
