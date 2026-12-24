/** Where a student can say they heard of UnoffIChO. Shared with the server, which keeps no others; labels are in HeardFrom.tsx. */
export const HEARD_FROM = ['peers', 'teacher', 'linkedin', 'instagram', 'x', 'discord', 'reddit', 'search', 'other'] as const;
export type HeardFrom = (typeof HEARD_FROM)[number];
