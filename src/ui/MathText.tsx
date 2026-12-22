import { Fragment } from 'react';
import { breakEquation } from './breakEquation';
import { Tex } from './Tex';

/**
 * Prose with inline maths: each $…$ is set by KaTeX, the rest is plain text. Calculation
 * questions, case-study stems and explanations are written this way (see CONTENT.md).
 */
export function MathText({ children }: { children: string }) {
  return children.split('$').map((part, i) =>
    i % 2
      ? breakEquation(part).map((piece, j) => (
          <Fragment key={`${i}.${j}`}>
            {j > 0 && ' '}
            <Tex>{piece}</Tex>
          </Fragment>
        ))
      : part,
  );
}
