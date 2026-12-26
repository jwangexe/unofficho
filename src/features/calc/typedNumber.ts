/**
 * The number typed in a box; NaN if it is not one. A decimal comma is taken, but not where it could be marking thousands
 * (1,000): that would quietly make the number a thousand times smaller.
 */
export const typedNumber = (text: string) => {
  const typed = text.trim().replaceAll('−', '-');
  const t = /^[-+]?[1-9]\d{0,2},\d{3}$/.test(typed) ? typed : typed.replace(',', '.');
  return /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(t) && Number.isFinite(Number(t)) ? Number(t) : NaN;
};
