import { expect, it } from 'vitest';
import { loadLocale, tr } from '@/i18n';

it('captions the answer sheet in English whatever the interface language', async () => {
  const { gcseTemplates } = await import('@/data/templates/gcse');
  const { describeNode } = await import('@/engine/approach');
  const english = gcseTemplates.flatMap((t) => t.reference.map((n) => describeNode(t, n).caption));

  await loadLocale('fr');
  expect(tr('Divide')).not.toBe('Divide');
  // As the app does: the language first, then everything that reads it.
  const { englishCaption } = await import('@/features/worksheets/worksheet');
  expect(gcseTemplates.flatMap((t) => t.reference.map((n) => englishCaption(t, n)))).toEqual(english);
});
