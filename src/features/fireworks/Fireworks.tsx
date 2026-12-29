import { useEffect, useRef } from 'react';
import { COLOURS, drop, LIFE, newShow, rocketY, spread, stepShow } from './show';

/** Flame colours: strontium, calcium, sodium, copper and potassium. Deeper on the paper-white theme, where pale ones would not show. */
const FLAMES: Record<'light' | 'dark', string[]> = {
  light: ['#d3263b', '#dd5a1c', '#c98a00', '#0a8f7c', '#8a4fc4'],
  dark: ['#ff6b74', '#ff9a5c', '#ffd34d', '#5fe3c8', '#c9a0ff'],
};
/** How much of its path each spark trails behind it, in seconds. */
const TRAIL = 0.11;

/** New Year fireworks, behind the page: its words stay on top and readable, and every tap goes to the page. */
export default function Fireworks() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let width = 0;
    let height = 0;
    const resize = () => {
      width = innerWidth;
      height = innerHeight;
      const scale = Math.min(2, devicePixelRatio || 1);
      canvas.width = width * scale;
      canvas.height = height * scale;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.lineCap = 'round';
    };
    resize();

    const show = newShow();
    const draw = () => {
      const flames = FLAMES[document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'];
      ctx.clearRect(0, 0, width, height);
      ctx.lineWidth = 2;
      for (const r of show.rockets) {
        ctx.globalAlpha = 0.6;
        ctx.strokeStyle = flames[r.colour % COLOURS]!;
        ctx.beginPath();
        ctx.moveTo(r.x, rocketY(r, height, r.age - 0.07));
        ctx.lineTo(r.x, rocketY(r, height));
        ctx.stroke();
      }
      // One path for each burst, so a phone draws a handful of lines a frame, not hundreds.
      for (const b of show.bursts) {
        const before = Math.max(0, b.age - TRAIL);
        const [out, outBefore] = [spread(b.age) * b.reach, spread(before) * b.reach];
        const [down, downBefore] = [drop(b.age), drop(before)];
        ctx.globalAlpha = 0.7 * (1 - (b.age / LIFE) ** 2);
        ctx.strokeStyle = flames[b.colour % COLOURS]!;
        ctx.beginPath();
        for (let i = 0; i < b.sparks.length; i += 2) {
          const [dx, dy] = [b.sparks[i]!, b.sparks[i + 1]!];
          ctx.moveTo(b.x + dx * outBefore, b.y + dy * outBefore + downBefore);
          ctx.lineTo(b.x + dx * out, b.y + dy * out + down);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };

    let frame = 0;
    let last = 0;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      stepShow(show, width, height, Math.min(0.05, (now - last) / 1000));
      last = now;
      draw();
    };
    /** Runs only while the tab can be seen, and carries on from where it stopped. */
    const play = () => {
      cancelAnimationFrame(frame);
      if (document.hidden) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    play();
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', play);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', play);
    };
  }, []);
  return <canvas ref={ref} aria-hidden data-fireworks className="pointer-events-none fixed inset-0 -z-10 size-full print:hidden" />;
}
