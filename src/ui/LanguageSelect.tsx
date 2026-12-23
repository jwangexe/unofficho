import { chooseLocale, currentLocale, LOCALES, tr, type Locale } from '@/i18n';

/** The app's language. Each is named in itself, so a student can find theirs whatever is showing. Choosing one reloads the page. */
export function LanguageSelect({ className = '' }: { className?: string }) {
  return (
    <select
      aria-label={tr('Language')}
      value={currentLocale()}
      onChange={(e) => chooseLocale(e.target.value as Locale)}
      className={`min-h-11 rounded-md border border-border bg-surface-2 px-2 text-base text-text ${className}`}
    >
      {Object.entries(LOCALES).map(([id, { name, lang }]) => (
        <option key={id} value={id} lang={lang}>
          {name}
        </option>
      ))}
    </select>
  );
}
