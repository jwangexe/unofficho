/** The fireworks themselves, apart from the drawing: rockets go up, burst, and fade. */

/** Seconds from launch to burst: the same for every rocket, so bursts are as far apart as launches. */
const CLIMB = 1.1;
/** Seconds between launches, at least and at most. Under three bursts a second, so nobody is shown rapid flashes. */
const GAP = [0.7, 1.6] as const;
/** Seconds a burst lasts. */
export const LIFE = 1.9;
/** The most bursts there can be at once. */
export const MAX_BURSTS = Math.ceil(LIFE / GAP[0]);
const SPARKS = 44;
/** How many flame colours there are to pick from (see Fireworks.tsx). */
export const COLOURS = 5;

export interface Rocket {
  x: number;
  /** Where it bursts. */
  y: number;
  /** Seconds since launch. */
  age: number;
  colour: number;
}
export interface Burst extends Rocket {
  /** How far its sparks go, in px. */
  reach: number;
  /** Each spark's direction and speed, as [across, down] pairs up to 1 long. */
  sparks: Float32Array;
}
export interface Show {
  rockets: Rocket[];
  bursts: Burst[];
  /** Seconds to the next launch. */
  next: number;
}

export const newShow = (): Show => ({ rockets: [], bursts: [], next: 0.2 });

function burst({ x, y, colour }: Rocket, width: number): Burst {
  const sparks = new Float32Array(SPARKS * 2);
  for (let i = 0; i < SPARKS; i++) {
    const angle = ((i + Math.random()) / SPARKS) * Math.PI * 2;
    // Mostly near the rim, with some inside, as a sphere looks from the ground.
    const speed = Math.sin(Math.acos(Math.random() * 0.95));
    sparks[i * 2] = Math.cos(angle) * speed;
    sparks[i * 2 + 1] = Math.sin(angle) * speed;
  }
  return { x, y, colour, age: 0, reach: Math.min(170, Math.max(80, width * 0.28)) * (0.7 + Math.random() * 0.3), sparks };
}

/** Move the show on by `dt` seconds. */
export function stepShow(show: Show, width: number, height: number, dt: number) {
  for (const b of show.bursts) b.age += dt;
  show.bursts = show.bursts.filter((b) => b.age < LIFE);
  for (const r of show.rockets) {
    r.age += dt;
    if (r.age >= CLIMB) show.bursts.push(burst(r, width));
  }
  show.rockets = show.rockets.filter((r) => r.age < CLIMB);
  show.next -= dt;
  if (show.next <= 0) {
    show.next = GAP[0] + Math.random() * (GAP[1] - GAP[0]);
    show.rockets.push({
      x: width * (0.12 + Math.random() * 0.76),
      // Round Rad, below the banner and above the homepage's small print.
      y: height * (0.2 + Math.random() * 0.22),
      age: 0,
      colour: Math.floor(Math.random() * COLOURS),
    });
  }
}

/** How high a rocket is: fast at first, slowing to its burst. */
export function rocketY(r: Rocket, height: number, age = r.age) {
  const left = 1 - Math.min(1, Math.max(0, age / CLIMB));
  return r.y + (height - r.y) * left * left;
}

/** How far a burst's sparks have gone out, as a part of its reach, and how far they have dropped, in px. */
export const spread = (age: number) => 1 - Math.exp(-3 * age);
export const drop = (age: number) => 22 * age * age;
