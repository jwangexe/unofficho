import { expect, it } from 'vitest';
import { toCsv } from '@/features/feedback/csv';

const row = (message: string, name: string | null = null) => ({
  id: 1,
  created_at: '2026-12-01',
  kind: 'idea' as const,
  message,
  name,
  page: '/calc',
});

it('writes one line per suggestion, with quotes doubled', () => {
  expect(toCsv([row('Say "hi", please')]).split('\n')).toEqual([
    '"id","created_at","kind","message","name","page"',
    '"1","2026-12-01","idea","Say ""hi"", please","","/calc"',
  ]);
});

it('never leaves a cell that a spreadsheet would run as a formula', () => {
  for (const s of ['=HYPERLINK("https://evil.example")', '+1', '-1+1', '@SUM(A1)', '\t=1', ' =1', '\n=1', '\r=1']) {
    expect(toCsv([row(s)])).toContain(`"'${s.replace(/"/g, '""')}"`);
    expect(toCsv([row('ok', s)])).toContain(`"'${s.replace(/"/g, '""')}"`);
  }
  expect(toCsv([row('K = 4 - 2')])).toContain('"K = 4 - 2"');
});
