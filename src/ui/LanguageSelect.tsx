import { HEADER_BUTTON } from '@/app/headerButton';
import { chooseLocale, currentLocale, LOCALES, tr, type Locale } from '@/i18n';
import { GlobeIcon } from './icons';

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

/** What fits under the globe in the header. */
const SHORT: Record<Locale, string> = { en: 'EN', 'zh-Hans': '简体', 'zh-Hant': '繁體', es: 'ES', fr: 'FR' };

/** The same choice in the header: a globe over the current language. The list itself lies over them, unseen, so a tap opens it. */
export function LanguageButton() {
  return (
    <div className={`${HEADER_BUTTON} relative rounded-md has-focus-visible:outline-2 has-focus-visible:outline-accent`}>
      <GlobeIcon width={20} height={20} />
      <span aria-hidden="true">{SHORT[currentLocale()]}</span>
      <LanguageSelect className="absolute inset-0 w-full cursor-pointer opacity-0" />
    </div>
  );
}
