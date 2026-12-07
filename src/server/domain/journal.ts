/** D5 — turns LanguageTool matches into a corrected text + per-fix feedback. Pure. */
export type LtMatch = { offset: number; length: number; message: string; replacements: { value: string }[]; rule?: { id?: string } };
export type Correction = { offset: number; length: number; from: string; to: string; explanation: string };

export function applyCorrections(text: string, matches: LtMatch[]): { corrected: string; feedback: Correction[] } {
  const feedback: Correction[] = [];
  let corrected = "";
  let cursor = 0;
  for (const m of [...matches].sort((a, b) => a.offset - b.offset)) {
    if (m.offset < cursor || m.offset + m.length > text.length) continue; // overlapping or out of range
    const from = text.slice(m.offset, m.offset + m.length);
    const to = m.replacements[0]?.value ?? from;
    feedback.push({ offset: m.offset, length: m.length, from, to, explanation: m.message });
    corrected += text.slice(cursor, m.offset) + to;
    cursor = m.offset + m.length;
  }
  return { corrected: corrected + text.slice(cursor), feedback };
}
