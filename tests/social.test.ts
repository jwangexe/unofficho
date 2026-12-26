import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SOCIAL } from '@/app/brand';
import { SocialLinks } from '@/features/home/SocialLinks';

const html = (X: string, Instagram: string) => renderToStaticMarkup(createElement(SocialLinks, { accounts: { X, Instagram } }));

describe('social links', () => {
  it('links each account by name', () => {
    const both = html('https://x.com/a', 'https://www.instagram.com/b');
    expect(both).toContain('href="https://x.com/a" rel="me" aria-label="UnoffIChO on X"');
    expect(both).toContain('href="https://www.instagram.com/b" rel="me" aria-label="UnoffIChO on Instagram"');
  });

  it('leaves out an account with no address', () => {
    expect(html('', 'https://www.instagram.com/b')).not.toContain('UnoffIChO on X');
    expect(html('', '')).toBe('');
  });

  it('has full addresses on the right sites', () => {
    if (SOCIAL.X) expect(SOCIAL.X).toMatch(/^https:\/\/x\.com\/\w+$/);
    if (SOCIAL.Instagram) expect(SOCIAL.Instagram).toMatch(/^https:\/\/www\.instagram\.com\/[\w.]+\/?$/);
  });
});
