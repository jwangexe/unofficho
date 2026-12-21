import { Tex } from './Tex';

/**
 * Prose with inline maths: each $…$ is set by KaTeX, the rest is plain text. Calculation
 * questions, case-study stems and explanations are written this way (see CONTENT.md).
 */
export function MathText({ children }: { children: string }) {
  return children.split('$').map((part, i) => (i % 2 ? <Tex key={i}>{part}</Tex> : part));
}
