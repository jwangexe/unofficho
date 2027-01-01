import { useEffect, useRef } from 'react';
import { ballAt, canScoop, crumble, hold, MAX_BALLS, MIN_R, scoop, stack, stepBalls, type Ball } from './balls';
import { drawBalls } from './drawBalls';
import { COL, columns, newFlake, push, settle, step, type Flake, type Surface } from './physics';
import { useSnow } from './store';

/** What snow settles on, besides the tab bar: not Rad, nor his hat. Only those with a background or a border: plain text has no top to hold it. */
const LEDGES = 'button, select, a[class*="rounded"]';
const MAX_LEDGES = 60;
/** How often to look for what is on the page, in ms. */
const SCAN = 250;

const COLOURS = {
  // White would not show on the paper-white theme. Flakes are faint, so one is never taken for a decimal point.
  light: { flake: 'rgb(140 173 203 / 0.5)', pile: '#dfeaf4', edge: '#9dbbd5', shade: '#b9cfe2' },
  dark: { flake: 'rgb(255 255 255 / 0.5)', pile: '#eef4f8', edge: '#ffffff', shade: '#bccddb' },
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

/** The ledges in view and not covered by something else, such as the header they have scrolled under. */
function findLedges(): Element[] {
  const found: Element[] = [];
  for (const el of document.querySelectorAll(LEDGES)) {
    if (found.length >= MAX_LEDGES) break;
    const box = el.getBoundingClientRect();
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
    if (!hasBox(el)) continue;
    const hit = document.elementFromPoint(box.left + box.width / 2, box.top + 3);
    if (hit && el.contains(hit)) found.push(el);
  }
  return found;
}

/** What a press is for, before the snow: anything that does something itself, and the canvases that can be dragged. */
const CONTROLS =
  'a, button, input, select, textarea, label, summary, [role="button"], [role="slider"], [role="dialog"], [contenteditable="true"], .react-flow';

/** Whether a press here would do nothing on the page, so the snow can have it. */
function isFree(e: MouseEvent) {
  const el = e.target;
  if (!(el instanceof Element) || el.closest(CONTROLS) || getComputedStyle(el).cursor === 'pointer') return false;
  // Nor on a scrollbar.
  return e.clientX < el.getBoundingClientRect().left + el.clientLeft + (el.clientWidth || Infinity);
}

/**
 * Snow over the whole app. It is only drawn, so every tap and click goes through to what is under it, except that a mouse
 * can roll the snow on the ground into balls and stack them, where there is no button or the like under the pointer.
 */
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
    const balls: Ball[] = [];
    /** The ball in the mouse's hand, and where on it the mouse took hold. */
    let held: { ball: Ball; dx: number; dy: number } | null = null;
    /** Where the mouse pressed on the snow: a ball starts once it moves, so a plain click leaves nothing behind. */
    let pressed: { x: number; y: number } | null = null;
    /** The press was for the snow, so its click is not for the page. */
    let swallow = false;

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
        const box = el.getBoundingClientRect();
        s.cap = 6 * depth;
        // In from the rounded corners.
        fit(s, box.left + 3, box.top, box.width - 6);
        surfaces.push(s);
      }
    };

    const draw = () => {
      const colour = COLOURS[document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'];
      ctx.clearRect(0, 0, width, height);
      ctx.lineJoin = 'round';
      // Before the drift, so that they sit in it.
      drawBalls(ctx, balls, colour);
      ctx.lineCap = 'butt';
      ctx.lineWidth = 1;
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
          edge.moveTo(s.x + start * COL, s.y);
          for (let k = start; k < i; k++) edge.lineTo(at(k), s.y - deep(k));
          edge.lineTo(Math.min(s.x + s.w, s.x + i * COL), s.y);
          const shape = new Path2D(edge);
          for (let k = i - 1; k >= start; k--) shape.lineTo(at(k), s.y + 0.5);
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
        canvas.dataset.balls = balls.map((b) => [b.x, b.y, b.r].map(Math.round).join()).join(' ');
        canvas.dataset.snowmen = String(balls.filter((b) => !b.on && stack(balls, b).length > 1).length);
      }
      place();
      stock(height);
      flakes = step(flakes, surfaces, width, height, now / 1000, dt, useSnow.getState().tuning);
      for (const s of surfaces) settle(s);
      stepBalls(balls, held?.ball ?? null, ground, width, dt);
      draw();
    };
    frame = requestAnimationFrame(tick);

    let from: { x: number; y: number; id: number } | null = null;
    const root = document.documentElement;
    const release = () => {
      const ball = held?.ball;
      held = null;
      pressed = null;
      root.style.cursor = '';
      root.style.userSelect = '';
      if (ball && ball.r < MIN_R) crumble(balls, ball, flakes);
    };
    const onDown = (e: PointerEvent) => {
      swallow = false;
      // Lifted outside the window.
      if (held || pressed) release();
      if (e.pointerType !== 'mouse' || e.button !== 0 || !isFree(e)) return;
      const ball = ballAt(balls, e.clientX, e.clientY);
      if (ball) held = { ball, dx: ball.x - e.clientX, dy: ball.y - e.clientY };
      else if (balls.length < MAX_BALLS && canScoop(ground, e.clientX, e.clientY)) pressed = { x: e.clientX, y: e.clientY };
      else return;
      e.stopPropagation();
      // A mouse drag would otherwise select the text it passes over.
      root.style.userSelect = 'none';
      root.style.cursor = 'grabbing';
    };
    /** True while the mouse has snow in its hand. */
    const drag = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return false;
      if (held || pressed) {
        if (!(e.buttons & 1)) release();
        else if (pressed && Math.hypot(e.clientX - pressed.x, e.clientY - pressed.y) > 4) {
          const ball = scoop(ground, pressed.x);
          balls.push(ball);
          held = { ball, dx: 0, dy: 0 };
          pressed = null;
        }
      }
      if (held) {
        swallow = true;
        hold(balls, held.ball, e.clientX + held.dx, e.clientY + held.dy, ground, width);
      }
      if (held || pressed) return true;
      const grab =
        isFree(e) && (ballAt(balls, e.clientX, e.clientY) || (balls.length < MAX_BALLS && canScoop(ground, e.clientX, e.clientY)));
      root.style.cursor = grab ? 'grab' : '';
      return false;
    };
    const onMouseDown = (e: MouseEvent) => {
      if (held || pressed) e.preventDefault();
    };
    const onClick = (e: MouseEvent) => {
      if (swallow) e.stopPropagation();
      swallow = false;
    };
    const onDoubleClick = (e: MouseEvent) => {
      const ball = isFree(e) && ballAt(balls, e.clientX, e.clientY);
      if (ball) crumble(balls, ball, flakes);
    };
    const onMove = (e: PointerEvent) => {
      if (drag(e)) {
        from = null;
        return;
      }
      if (from?.id === e.pointerId)
        push(flakes, surfaces, e.clientX, e.clientY, e.clientX - from.x, e.clientY - from.y, useSnow.getState().tuning.touch);
      from = { x: e.clientX, y: e.clientY, id: e.pointerId };
    };
    // A finger lifted and put down elsewhere has not swept across the gap.
    const onEnd = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') from = null;
      else if (held || pressed) release();
    };
    const onScroll = () => {
      scanned = Math.min(scanned, performance.now() - SCAN + 60);
    };
    window.addEventListener('resize', resize);
    window.addEventListener('pointerdown', onDown, { capture: true });
    window.addEventListener('mousedown', onMouseDown, { capture: true });
    window.addEventListener('click', onClick, { capture: true });
    window.addEventListener('dblclick', onDoubleClick, { capture: true });
    window.addEventListener('blur', release);
    window.addEventListener('pointermove', onMove, { passive: true, capture: true });
    window.addEventListener('pointerup', onEnd, { passive: true, capture: true });
    window.addEventListener('pointercancel', onEnd, { passive: true, capture: true });
    window.addEventListener('scroll', onScroll, { passive: true, capture: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      release();
      window.removeEventListener('pointerdown', onDown, { capture: true });
      window.removeEventListener('mousedown', onMouseDown, { capture: true });
      window.removeEventListener('click', onClick, { capture: true });
      window.removeEventListener('dblclick', onDoubleClick, { capture: true });
      window.removeEventListener('blur', release);
      window.removeEventListener('pointermove', onMove, { capture: true });
      window.removeEventListener('pointerup', onEnd, { capture: true });
      window.removeEventListener('pointercancel', onEnd, { capture: true });
      window.removeEventListener('scroll', onScroll, { capture: true });
    };
  }, []);
  return <canvas ref={ref} aria-hidden data-snow className="pointer-events-none fixed inset-0 z-50 size-full" />;
}
