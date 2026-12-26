import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { LoadFailed } from '@/app/LoadFailed';
import { replayEarlyTap } from '@/app/earlyTap';
import { loadLocale } from '@/i18n';
import '@/index.css';

// The app's constants call `tr` as they load, so its language comes first. (No top-level await: the app's chunk imports this one.)
void loadLocale()
  .then(() => import('@/app/App'))
  .then(({ App }) => {
    const root = document.getElementById('root')!;
    replayEarlyTap(root);
    createRoot(root).render(
      <StrictMode>
        <App />
      </StrictMode>,
    );
  })
  .catch((e: unknown) => {
    console.error(e);
    const root = document.getElementById('root')!;
    // The app itself did not arrive. A pre-rendered page still reads and links on without it; an empty one says so.
    if (!root.hasChildNodes()) createRoot(root).render(<LoadFailed />);
  });
