/**
 * A picture of part of the page, as a PNG. The element is copied into an SVG with the app's styles and the fonts it
 * uses, which the browser draws; nothing is sent anywhere and no library is needed.
 */

/** iPhones refuse canvases over about 16.7 million pixels. */
const MAX_PIXELS = 16_000_000;

const dataUrl = async (url: string) => {
  const blob = await (await fetch(url)).blob();
  return new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = () => reject(r.error ?? new Error('Could not read a font'));
    r.readAsDataURL(blob);
  });
};

const bare = (family: string) => family.replace(/["']/g, '');

/** Every style rule of the page, with the fonts in use built in: a picture cannot load files. */
async function pageStyles(): Promise<string> {
  const loaded = new Set([...document.fonts].filter((f) => f.status === 'loaded').map((f) => `${bare(f.family)}|${f.weight}|${f.style}`));
  const rules = [...document.styleSheets].flatMap((sheet) => {
    try {
      return [...sheet.cssRules].map((rule) => ({ rule, base: sheet.href ?? document.baseURI }));
    } catch {
      return []; // a browser extension's sheet, which the page may not read
    }
  });
  const css = await Promise.all(
    rules.map(async ({ rule, base }) => {
      if (!(rule instanceof CSSFontFaceRule)) return rule.cssText;
      const get = (p: string, or: string) => rule.style.getPropertyValue(p) || or;
      const [family, weight, style] = [bare(get('font-family', '')), get('font-weight', 'normal'), get('font-style', 'normal')];
      const names = [weight, weight === '400' ? 'normal' : weight === '700' ? 'bold' : weight === 'normal' ? '400' : '700'];
      const src = /url\(["']?([^"')]+)["']?\)/.exec(get('src', ''))?.[1];
      if (!src || !names.some((w) => loaded.has(`${family}|${w}|${style}`))) return '';
      const url = await dataUrl(new URL(src, base).href);
      return `@font-face{font-family:"${family}";font-weight:${weight};font-style:${style};src:url(${url})}`;
    }),
  );
  return css.join('\n');
}

export async function elementToPng(el: HTMLElement): Promise<Blob> {
  await document.fonts.ready;
  const width = Math.ceil(el.offsetWidth);
  const height = Math.ceil(el.offsetHeight);
  const copy = el.cloneNode(true) as HTMLElement;
  // The spoken copy of each formula is not seen, and doubles the size.
  copy.querySelectorAll('.katex-mathml').forEach((m) => m.remove());
  const own = getComputedStyle(el);
  Object.assign(copy.style, { width: `${width}px`, height: `${height}px`, fontFamily: own.fontFamily, lineHeight: own.lineHeight });
  const style = document.createElement('style');
  style.textContent = await pageStyles();
  copy.prepend(style);

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">` +
    `<foreignObject x="0" y="0" width="100%" height="100%">${new XMLSerializer().serializeToString(copy)}</foreignObject></svg>`;
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await img.decode();

  const scale = Math.min(2, Math.sqrt(MAX_PIXELS / (width * height)));
  const canvas = document.createElement('canvas');
  canvas.width = Math.floor(width * scale);
  canvas.height = Math.floor(height * scale);
  const ctx = canvas.getContext('2d')!;
  const draw = () => ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  draw();
  // Safari can draw the first time before the built-in fonts are ready.
  await new Promise((r) => setTimeout(r, 150));
  draw();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('The picture could not be made'))), 'image/png'),
  );
}

/** Save a picture: the share sheet on a phone (where "Save Image" puts it in Photos), a download elsewhere. */
export async function saveImage(blob: Blob, filename: string) {
  const file = new File([blob], filename, { type: 'image/png' });
  if (window.matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return; // the student closed the sheet
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
