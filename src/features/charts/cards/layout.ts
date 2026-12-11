import type { DayRecord } from "../../../domain/types";

export type Days = Record<string, DayRecord>;
/** Chart width in SVG units; charts scale to the card. */
export const W = 320;
export const barW = (n: number, width = W) => { const gap = n > 14 ? 2 : 4; return { gap, bw: (width - gap * (n - 1)) / n }; };
