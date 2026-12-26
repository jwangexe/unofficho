import { Component, type ReactNode } from 'react';
import { useLocation } from 'react-router';
import { tr } from '@/i18n';

/** In place of a page that did not arrive, usually because the connection dropped or a new version has replaced its file. */
export function LoadFailed() {
  return (
    <div className="mx-auto w-full max-w-xl px-4 pt-4">
      <h1 className="mb-4 text-2xl font-semibold">{tr('This page did not load')}</h1>
      <p className="mb-4 text-muted">{tr('Check your connection, then reload the page.')}</p>
      <button type="button" onClick={() => location.reload()} className="min-h-12 rounded-xl bg-accent px-6 font-semibold text-accent-ink">
        {tr('Reload')}
      </button>
    </div>
  );
}

class Boundary extends Component<{ at: string; instead: ReactNode; children: ReactNode }, { at: string; failed: boolean }> {
  override state = { at: this.props.at, failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  // Another page may well load: try again when the address changes.
  static getDerivedStateFromProps(props: { at: string }, state: { at: string }) {
    return props.at === state.at ? null : { at: props.at, failed: false };
  }
  override render() {
    return this.state.failed ? this.props.instead : this.props.children;
  }
}

/** Without this, one failed download takes the whole app off the screen. */
export function PageBoundary({ children }: { children: ReactNode }) {
  return (
    <Boundary at={useLocation().pathname} instead={<LoadFailed />}>
      {children}
    </Boundary>
  );
}

/** For decoration: if it does not load, the page does without. */
export const Optional = ({ children }: { children: ReactNode }) => (
  <Boundary at="" instead={null}>
    {children}
  </Boundary>
);
