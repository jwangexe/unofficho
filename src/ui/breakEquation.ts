/** The longest side of an equation, in characters of source, that fits on one line of a phone. */
const LONGEST_SIDE = 30;
/** The longest whole equation, counting \ce{}, that fits where there is least room: a numbered question on a 320 px screen. */
const LONGEST_WHOLE = 27;

/**
 * KaTeX never breaks inside \ce{…}, so a long equation is set as pieces that can wrap:
 * after the arrow, and at the last plus sign of a side that is still too long.
 */
export function breakEquation(tex: string): string[] {
  const m = tex.length > LONGEST_WHOLE && /^\\ce\{([^{}]+ (?:->|<=>)) ([^{}]+)\}$/.exec(tex);
  if (!m) return [tex];
  return [m[1]!, m[2]!].flatMap((side) => {
    const plus = side.length > LONGEST_SIDE ? side.lastIndexOf(' + ') : -1;
    return plus < 0 ? [`\\ce{${side}}`] : [`\\ce{${side.slice(0, plus)}} {}+{}`, `\\ce{${side.slice(plus + 3)}}`];
  });
}
