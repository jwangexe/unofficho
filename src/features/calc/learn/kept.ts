import type { CalcInstance } from '@/engine/template';

/** Each lesson's two questions as last dealt, by lesson id, to carry on with after leaving Learn. Their working is in the calc store. */
export const keptLessons = new Map<string, readonly CalcInstance[]>();
