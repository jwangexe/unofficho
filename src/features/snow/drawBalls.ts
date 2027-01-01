import { stack, type Ball } from './balls';

const COAL = '#2b3442';
const TWIG = '#7a5230';
const CARROT = '#f0812c';
const SCARF = '#d63a3a';

export interface BallColours {
  pile: string;
  edge: string;
  shade: string;
}

type Ctx = CanvasRenderingContext2D;

function dot(ctx: Ctx, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function snowball(ctx: Ctx, b: Ball, colour: BallColours) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.beginPath();
  ctx.arc(0, 0, b.r, 0, Math.PI * 2);
  ctx.fillStyle = colour.pile;
  ctx.fill();
  ctx.clip();
  // Shaded on the side away from the light, whichever way it has rolled.
  ctx.fillStyle = colour.shade;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.arc(0, 0, b.r + 2, 0, Math.PI * 2);
  ctx.arc(-b.r * 0.22, -b.r * 0.25, b.r * 1.02, 0, Math.PI * 2, true);
  ctx.fill();
  // Dents, which show it rolling.
  ctx.rotate(b.angle);
  ctx.globalAlpha = 0.8;
  ctx.strokeStyle = colour.shade;
  ctx.lineWidth = Math.max(1, b.r * 0.05);
  for (const [turn, out] of [
    [0.4, 0.55],
    [2.3, 0.62],
    [4.3, 0.5],
  ] as const) {
    ctx.beginPath();
    ctx.arc(Math.cos(turn) * out * b.r, Math.sin(turn) * out * b.r, b.r * 0.16, turn - 1, turn + 1);
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = colour.edge;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
  ctx.stroke();
}

function arms(ctx: Ctx, { x, y, r }: Ball) {
  ctx.strokeStyle = TWIG;
  ctx.lineWidth = Math.max(1.5, r * 0.09);
  ctx.beginPath();
  for (const side of [-1, 1]) {
    ctx.moveTo(x + side * r * 0.8, y - r * 0.2);
    ctx.lineTo(x + side * r * 1.75, y - r * 0.85);
    ctx.moveTo(x + side * r * 1.45, y - r * 0.645);
    ctx.lineTo(x + side * r * 1.8, y - r * 0.5);
  }
  ctx.stroke();
}

function buttons(ctx: Ctx, { x, y, r }: Ball) {
  ctx.fillStyle = COAL;
  for (const at of [-0.3, 0.05, 0.4]) dot(ctx, x, y + r * at, Math.max(1.2, r * 0.08));
}

function scarf(ctx: Ctx, head: Ball) {
  const { x, r } = head;
  const y = head.y + r * 0.78;
  ctx.strokeStyle = SCARF;
  ctx.lineWidth = r * 0.3;
  ctx.beginPath();
  ctx.moveTo(x - r * 0.66, y - r * 0.08);
  ctx.quadraticCurveTo(x, y + r * 0.26, x + r * 0.66, y - r * 0.08);
  ctx.moveTo(x + r * 0.4, y + r * 0.08);
  ctx.lineTo(x + r * 0.52, y + r * 0.75);
  ctx.stroke();
}

function face(ctx: Ctx, { x, y, r }: Ball) {
  ctx.fillStyle = COAL;
  for (const side of [-1, 1]) dot(ctx, x + side * r * 0.32, y - r * 0.25, Math.max(1.3, r * 0.1));
  for (const turn of [0.5, 1, 1.57, 2.14, 2.64])
    dot(ctx, x + Math.cos(turn) * r * 0.48, y + Math.sin(turn) * r * 0.4 + r * 0.08, Math.max(0.9, r * 0.055));
  ctx.fillStyle = CARROT;
  ctx.beginPath();
  ctx.moveTo(x - r * 0.05, y - r * 0.12);
  ctx.lineTo(x + r * 0.75, y + r * 0.08);
  ctx.lineTo(x - r * 0.05, y + r * 0.14);
  ctx.closePath();
  ctx.fill();
}

/** Two balls or three, one on top of another, are a snowman: he gets his face, scarf, buttons and arms. */
export function drawBalls(ctx: Ctx, balls: readonly Ball[], colour: BallColours) {
  ctx.lineCap = 'round';
  for (const bottom of balls) {
    if (bottom.on) continue;
    const all = stack(balls, bottom);
    const head = all.length > 1 ? all.at(-1)! : null;
    const chest = all.at(-2);
    if (head && chest) arms(ctx, chest);
    for (const b of all) snowball(ctx, b, colour);
    if (head && chest) {
      buttons(ctx, chest);
      scarf(ctx, head);
      face(ctx, head);
    }
  }
}
