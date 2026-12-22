import { CHANGELOG } from '@/data/changelog';
import { TITLES } from '@/app/seo';
import { Page } from '@/ui/Page';
import { useDocumentTitle } from '@/ui/useDocumentTitle';

const day = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/** Entries released together, under one version. */
const RELEASES = [...new Set(CHANGELOG.map((e) => e.version))].map((version) => {
  const entries = CHANGELOG.filter((e) => e.version === version);
  return { version, date: entries[0]!.date, entries };
});

export default function Changelog() {
  useDocumentTitle(TITLES.changelog);
  return (
    <Page title="What's new">
      <ol className="space-y-4">
        {RELEASES.map(({ version, date, entries }) => (
          <li key={version} className="border-l-2 border-accent/40 pl-3">
            <p className="text-xs font-semibold text-muted">
              <span className="text-accent">Version {version}</span> · <time dateTime={date}>{day(date)}</time>
            </p>
            {entries.map((e) => (
              <div key={e.text} className="mt-1">
                {e.title && <h2 className="text-lg font-semibold">{e.title}</h2>}
                <p className="leading-relaxed">{e.text}</p>
                {e.items && (
                  <ul className="mt-2 list-disc space-y-1.5 pl-5 leading-relaxed">
                    {e.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </li>
        ))}
      </ol>
    </Page>
  );
}
