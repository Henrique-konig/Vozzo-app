import { CEFR, type CefrLevel } from "./schema";

export const cefrOrder = (l: CefrLevel) => CEFR.indexOf(l);
export const nextLevel = (l: CefrLevel): CefrLevel | null => CEFR[cefrOrder(l) + 1] ?? null;
export const prevLevel = (l: CefrLevel): CefrLevel | null => CEFR[cefrOrder(l) - 1] ?? null;
