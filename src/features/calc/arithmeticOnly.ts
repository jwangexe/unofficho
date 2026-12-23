/**
 * GCSE students get no formula sheet, so Exam at GCSE offers only arithmetic: + − × ÷, a weighted sum, unit conversion, typed numbers, and the
 * constants on the level's data sheet.
 */
import { LEVELS } from '@/data/levels';
import type { ArithOp } from '@/engine/graph';
import { tr } from '@/i18n';

const OPS: ReadonlySet<ArithOp> = new Set<ArithOp>(['add', 'sub', 'mul', 'div', 'sum', 'convert']);
export const isArithmetic = (d: { op: ArithOp }) => OPS.has(d.op);
/** An operation under a name and symbol GCSE students know: Hess's law comes later. */
export const plainName = <T extends { op: ArithOp; symbol: string; name: string }>(d: T): T =>
  d.op === 'sum' ? { ...d, symbol: '2a − b', name: tr('Weighted sum or difference') } : d;
export const isGcseConstant = (id: string) => id in LEVELS.gcse.notation.constants;
export const ARITHMETIC_NOTE = tr('You don’t get a formula sheet in GCSE Chemistry, so Exam has only arithmetic.');
