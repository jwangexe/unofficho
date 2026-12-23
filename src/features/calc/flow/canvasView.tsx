import { ControlButton, useNodesInitialized, useReactFlow, type FitViewOptions } from '@xyflow/react';
import { useEffect, useRef } from 'react';
import type { PaneSize } from '../../flowchart/usePaneSize';
import { useFullScreen } from '../view';
import { tr } from '@/i18n';

/** Fit the blocks to the canvas once they are measured, and again when the canvas itself changes size (full screen, a rotated phone). */
export function useFitToPane({ width, height }: PaneSize, options: FitViewOptions, on: boolean) {
  const rf = useReactFlow();
  const measured = useNodesInitialized();
  const last = useRef({ width: 0, height: 0 });
  useEffect(() => {
    if (!on || !measured || !width || !height) return;
    // A line of text coming or going beside the canvas is no reason to move the blocks.
    if (Math.abs(width - last.current.width) < 40 && Math.abs(height - last.current.height) < 40) return;
    // A frame later, so React Flow has seen the new size too.
    const frame = requestAnimationFrame(() => {
      last.current = { width, height };
      void rf.fitView(options);
    });
    return () => cancelAnimationFrame(frame);
  }, [on, measured, width, height, rf]); // eslint-disable-line react-hooks/exhaustive-deps
  /** Fit again, after the blocks have been moved. */
  return () => requestAnimationFrame(() => void rf.fitView(options));
}

/** Beside the zoom buttons: give the card the whole screen, without the app's bars. */
export function FullScreenControl() {
  const { on, set } = useFullScreen();
  const label = on ? tr('Exit full screen') : tr('Full screen');
  return (
    <ControlButton onClick={() => set(!on)} aria-label={label} title={label}>
      <svg viewBox="0 0 14 14" aria-hidden>
        <path
          d={
            on
              ? 'M4 0h2v6H0V4h4zM8 0h2v4h4v2H8zM0 8h6v6H4v-4H0zM8 8h6v2h-4v4H8z'
              : 'M0 0h6v2H2v4H0zM8 0h6v6h-2V2H8zM0 8h2v4h4v2H0zM12 8h2v6H8v-2h4z'
          }
        />
      </svg>
    </ControlButton>
  );
}
