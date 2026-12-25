import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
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
  });
