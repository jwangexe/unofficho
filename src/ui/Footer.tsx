import { DISCLAIMER } from '@/app/brand';
import { tr } from '@/i18n';
import { LanguageSelect } from './LanguageSelect';

export function Footer() {
  return (
    <footer className="mt-10 border-t border-border px-4 py-6 text-center text-xs leading-relaxed text-muted">
      <LanguageSelect className="mb-4" />
      <p>{tr(DISCLAIMER)}</p>
    </footer>
  );
}
