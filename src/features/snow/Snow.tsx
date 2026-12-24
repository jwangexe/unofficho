import { useEffect, useRef } from 'react';
import { COL, columns, newFlake, push, settle, step, topAt, type Flake, type Surface } from './physics';
import { useSnow } from './store';

/** What snow settles on, besides the tab bar. Only those with a background or a border: plain text has no top to hold it. */
const LEDGES = 'button, select, a[class*="rounded"], svg.rad';
const MAX_LEDGES = 60;
/** How often to look for what is on the page, in ms. */
const SCAN = 250;

const COLOURS = {
  // White would not show on the paper-white theme. Flakes are faint, so one is never taken for a decimal point.
  light: { flake: 'rgb(140 173 203 / 0.5)', pile: '#dfeaf4', edge: '#9dbbd5' },
  dark: { flake: 'rgb(255 255 255 / 0.5)', pile: '#eef4f8', edge: '#ffffff' },
};

const solid = new WeakMap<Element, boolean>();
/** Whether it has a visible box. Remembered: reading styles is slow. */
function hasBox(el: Element) {
  let yes = solid.get(el);
  if (yes === undefined) {
    const css = getComputedStyle(el);
    yes = !/^(transparent|rgba\(0, 0, 0, 0\))$/.test(css.backgroundColor) || parseFloat(css.borderTopWidth) > 0;
    solid.set(el, yes);
  }
  return yes;
}

/** Rad's body, which bobs up and down inside the drawing. */
const radBody = (svg: Element) => svg.querySelector('circle.rad-fill[r="46"]') ?? svg;

/**
 * The top edge of Rad's hat (src/ui/Rad.tsx), as [across, down] from the corner of the box around Rad's body, where the body
 * is 92 wide. The electron at the tip holds no snow.
 */
const HAT = [
  [9, 8],
  [15, 4.5],
  [20, 2],
  [24, -3],
  [27, -11.5],
  [30, -17],
  [38, -26],
  [46, -31],
  [55, -25],
  [63, -15.5],
  [69, -5],
  [72, 2],
  [77, 4.5],
  [83, 8],
] as const;

/** The ledges in view and not covered by something else, such as the header they have scrolled under. */
function findLedges(): Element[] {
  const found: Element[] = [];
  for (const el of document.querySelectorAll(LEDGES)) {
    if (found.length >= MAX_LEDGES) break;
    const box = el.getBoundingClientRect();
    const round = el.tagName === 'svg';
    if (
      box.width < 36 ||
      box.height < 20 ||
      box.height > 240 ||
      box.top < 8 ||
      box.top > innerHeight ||
      box.right < 0 ||
      box.left > innerWidth
    )
      continue;
    if (!round && !hasBox(el)) continue;
    const hit = document.elementFromPoint(box.left + box.width / 2, box.top + (round ? box.height / 2 : 3));
    if (hit && el.contains(hit)) found.push(el);
  }
  return found;
}

/** Snow over the whole app. It is only drawn: every tap and click goes through to what is under it. */
export default function Snow() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let width = 0;
    let height = 0;
    /** Flakes for a normal fall on this screen. */
    let usual = 0;
    let flakes: Flake[] = [];
    const resize = () => {
      width = innerWidth;
      height = innerHeight;
      const scale = Math.min(2, devicePixelRatio || 1);
      canvas.width = width * scale;
      canvas.height = height * scale;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      usual = Math.min(150, Math.max(45, (width * height) / 7000));
    };
    resize();
    /** Add or take away flakes, to match the screen and the slider. */
    const stock = (top: number) => {
      const wanted = Math.round(usual * useSnow.getState().tuning.amount);
      let falling = flakes.reduce((n, f) => n + (f.loose ? 0 : 1), 0);
      if (falling > wanted) flakes = flakes.filter((f) => f.loose || falling-- <= wanted);
      else for (; falling < wanted; falling++) flakes.push(newFlake(width, Math.random() * height - top));
    };
    stock(0);

    const ground: Surface = { x: 0, y: height, w: width, cap: 0, ground: true, h: new Float32Array(1) };
    // Snow stays with its button when the page scrolls, and goes when the button does.
    const piles = new Map<Element, Surface>();
    let ledges: Element[] = [];
    let surfaces: Surface[] = [ground];

    const fit = (s: Surface, x: number, y: number, w: number) => {
      s.x = x;
      s.y = y;
      s.w = w;
      const n = columns(w);
      if (s.h.length !== n) {
        const h = new Float32Array(n);
        h.set(s.h.subarray(0, n));
        s.h = h;
      }
    };
    /** Where everything is now. */
    const place = () => {
      const { depth } = useSnow.getState().tuning;
      const bar = document.querySelector('[data-snow-ground]');
      ground.cap = (width < 640 ? 11 : 20) * depth;
      fit(ground, 0, bar?.getBoundingClientRect().top ?? height, width);
      surfaces = [ground];
      for (const el of ledges) {
        if (!el.isConnected) continue;
        let s = piles.get(el);
        if (!s) piles.set(el, (s = { x: 0, y: 0, w: 0, cap: 6, h: new Float32Array(1) }));
        if (el.tagName === 'svg') {
          const box = radBody(el).getBoundingClientRect();
          const hat = el.querySelector('[data-hat]');
          if (hat) {
            const unit = box.width / 92;
            const lean = Number(hat.getAttribute('data-hat'));
            const from = HAT[0][0];
            // Leaning moves the tip and leaves the brim.
            s.outline = HAT.map(([x, y]) => [(x - from + (y < -20 ? lean : 0)) * unit, y * unit]);
            s.bare = [(38 + lean - 1.5 - from) * unit, (54 + lean + 1.5 - from) * unit];
            s.cap = Math.max(2, 6 * unit) * depth;
            fit(s, box.left + from * unit, box.top, (HAT.at(-1)![0] - from) * unit);
          } else {
            s.radius = box.width / 2;
            s.cap = Math.max(3, box.width * 0.13) * depth;
            fit(s, box.left + box.width * 0.1, box.top, box.width * 0.8);
          }
        } else {
          const box = el.getBoundingClientRect();
          s.cap = 6 * depth;
          // In from the rounded corners.
          fit(s, box.left + 3, box.top, box.width - 6);
        }
        surfaces.push(s);
      }
    };

    const draw = () => {
      const colour = COLOURS[document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'];
      ctx.clearRect(0, 0, width, height);
      ctx.lineJoin = 'round';
      for (const s of surfaces) {
        const n = s.h.length;
        // Each run of strips with snow on them is one shape.
        for (let i = 0; i < n; i++) {
          if (s.h[i]! < 0.3) continue;
          const start = i;
          while (i < n && s.h[i]! >= 0.3) i++;
          const at = (k: number) => Math.min(s.x + s.w, s.x + (k + 0.5) * COL);
          const deep = (k: number) => ((s.h[k - 1] ?? s.h[k]!) + 2 * s.h[k]! + (s.h[k + 1] ?? s.h[k]!)) / 4;
          const edge = new Path2D();
          edge.moveTo(s.x + start * COL, topAt(s, start));
          for (let k = start; k < i; k++) edge.lineTo(at(k), topAt(s, k) - deep(k));
          edge.lineTo(Math.min(s.x + s.w, s.x + i * COL), topAt(s, i - 1));
          const shape = new Path2D(edge);
          for (let k = i - 1; k >= start; k--) shape.lineTo(at(k), topAt(s, k) + 0.5);
          ctx.fillStyle = colour.pile;
          ctx.fill(shape);
          ctx.strokeStyle = colour.edge;
          ctx.stroke(edge);
        }
      }
      ctx.fillStyle = colour.flake;
      ctx.beginPath();
      const { size } = useSnow.getState().tuning;
      for (const f of flakes) {
        ctx.moveTo(f.x + f.r * size, f.y);
        ctx.arc(f.x, f.y, f.r * size, 0, Math.PI * 2);
      }
      ctx.fill();
    };

    let last = performance.now();
    let scanned = -Infinity;
    let frame = 0;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (now - scanned > SCAN) {
        scanned = now;
        ledges = findLedges();
        for (const el of piles.keys()) if (!el.isConnected) piles.delete(el);
        // For the tests: roughly how much snow has settled.
        canvas.dataset.ground = String(Math.round(ground.h.reduce((a, b) => a + b, 0)));
        canvas.dataset.ledges = String(Math.round(surfaces.reduce((a, s) => a + (s.ground ? 0 : s.h.reduce((x, y) => x + y, 0)), 0)));
      }
      place();
      stock(height);
      flakes = step(flakes, surfaces, width, height, now / 1000, dt, useSnow.getState().tuning);
      for (const s of surfaces) settle(s);
      draw();
    };
    frame = requestAnimationFrame(tick);

    let from: { x: number; y: number; id: number } | null = null;
    const onMove = (e: PointerEvent) => {
      if (from?.id === e.pointerId)
        push(flakes, surfaces, e.clientX, e.clientY, e.clientX - from.x, e.clientY - from.y, useSnow.getState().tuning.touch);
      from = { x: e.clientX, y: e.clientY, id: e.pointerId };
    };
    // A finger lifted and put down elsewhere has not swept across the gap.
    const onEnd = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') from = null;
    };
    const onScroll = () => {
      scanned = Math.min(scanned, performance.now() - SCAN + 60);
    };
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onMove, { passive: true, capture: true });
    window.addEventListener('pointerup', onEnd, { passive: true, capture: true });
    window.addEventListener('pointercancel', onEnd, { passive: true, capture: true });
    window.addEventListener('scroll', onScroll, { passive: true, capture: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove, { capture: true });
      window.removeEventListener('pointerup', onEnd, { capture: true });
      window.removeEventListener('pointercancel', onEnd, { capture: true });
      window.removeEventListener('scroll', onScroll, { capture: true });
    };
  }, []);
  return <canvas ref={ref} aria-hidden data-snow className="pointer-events-none fixed inset-0 z-50 size-full" />;
}
