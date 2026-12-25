export const APP_NAME = 'UnoffIChO';
export const DOMAIN = 'unofficho.org';
export const DISCLAIMER =
  'Unofficial and independent. Not affiliated with the International Chemistry Olympiad, the Royal Society of Chemistry, the University of Cambridge or any exam board.';
export const AUTHOR = {
  name: 'Yijun Wang',
  /** The short line under the homepage heading. */
  byline: 'IChO 2026 gold (UK team) · IOAI 2026 bronze',
  credentials: '2026 IChO gold medallist and IOAI bronze medallist',
  interests: 'metal coordination complexes, AI alignment research and Greco-Roman literature',
  /** The author's one-line welcome, beside Rad on the homepage. */
  intro: 'I built UnoffIChO as a way to practise chemistry calculations in a queue or on a train, without scratch paper or a calculator.',
} as const;
/** The app's own accounts, as full addresses such as https://x.com/name. Their icons show on the homepage once filled in. */
export const SOCIAL: Record<'X' | 'Instagram', string> = {
  X: '',
  Instagram: '',
};
