/**
 * Writes src/data/templates/papers/catalogue.json: the titles, topics and formulas of every past-paper task, which the
 * app lists without downloading the papers. Run it after changing a paper: node scripts/paper-catalogue.ts
 */
import { writeFileSync } from 'node:fs';
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' });
try {
  const { PAPERS } = await server.ssrLoadModule('/src/data/templates/papers/index.ts');
  const { catalogueText } = await server.ssrLoadModule('/src/data/templates/papers/makeCatalogue.ts');
  writeFileSync('src/data/templates/papers/catalogue.json', catalogueText(PAPERS));
  console.log(`paper catalogue: ${PAPERS.length} problems`);
} finally {
  await server.close();
}
