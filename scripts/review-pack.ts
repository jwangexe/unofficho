/**
 * Writes review-pack/gcse-stoichiometry.html: one self-contained page a chemist can open offline to check the GCSE
 * stoichiometry questions and send notes back. Uses Vite's SSR loader, as prerender.ts does. See review-pack-lib.ts.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';

const OUT = 'review-pack/gcse-stoichiometry.html';
const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' });

try {
  const lib = await server.ssrLoadModule('/scripts/review-pack-lib.ts');
  const { gcseTemplates } = await server.ssrLoadModule('/src/data/templates/gcse.ts');
  const pack = lib.buildPack(gcseTemplates, new Date().toISOString().slice(0, 10));
  mkdirSync('review-pack', { recursive: true });
  writeFileSync(OUT, lib.renderPack(pack));

  const questions: { mistakes: unknown[] }[] = pack.sittings.flatMap((s: { questions: unknown[] }) => s.questions);
  const mistakes = questions.reduce((n, q) => n + q.mistakes.length, 0);
  console.log(`review-pack: ${questions.length} questions in ${pack.sittings.length} sittings, ${mistakes} mistakes → ${OUT}`);
} finally {
  await server.close();
}
