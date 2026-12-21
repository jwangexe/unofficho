import type { ReactNode } from 'react';
import { Footer } from './Footer';

/** Standard scrolling page: content column plus the disclaimer footer. */
export function Page({ title, children, wide = false }: { title?: string; children: ReactNode; wide?: boolean }) {
  // Reading pages keep a narrow column; `wide` pages (lists, dashboards) use the app width on a laptop.
  return (
    <div className={`mx-auto w-full px-4 pt-4 ${wide ? 'max-w-(--w-app)' : 'max-w-xl'}`}>
      {title && <h1 className="mb-4 text-2xl font-semibold">{title}</h1>}
      {children}
      <Footer />
    </div>
  );
}
