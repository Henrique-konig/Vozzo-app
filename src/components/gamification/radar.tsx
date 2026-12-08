export const SKILL_PT: Record<string, string> = { VOCABULARY: "Vocabulário", GRAMMAR: "Gramática", READING: "Leitura", LISTENING: "Escuta", WRITING: "Escrita", SPEAKING: "Fala" };

/** Skill radar chart (pure SVG). `previous` drawn as a dashed outline for week-over-week comparison. */
export function SkillRadar({ scores, previous, size = 260 }: { scores: Record<string, number>; previous?: Record<string, number> | null; size?: number }) {
  const skills = Object.keys(scores);
  if (skills.length < 3) return null;
  const c = size / 2;
  const r = c - 40;
  const pt = (i: number, v: number) => {
    const a = (Math.PI * 2 * i) / skills.length - Math.PI / 2;
    return [c + Math.cos(a) * r * v, c + Math.sin(a) * r * v] as const;
  };
  const poly = (vals: Record<string, number>) => skills.map((s, i) => pt(i, vals[s] ?? 0).join(",")).join(" ");
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="mx-auto w-full max-w-xs" role="img" aria-label={skills.map((s) => `${SKILL_PT[s] ?? s}: ${Math.round(scores[s] * 100)}%`).join(", ")}>
      {[0.25, 0.5, 0.75, 1].map((f) => (
        <polygon key={f} points={skills.map((_, i) => pt(i, f).join(",")).join(" ")} fill="none" stroke="var(--border)" />
      ))}
      {previous && <polygon points={poly(previous)} fill="none" stroke="var(--muted)" strokeDasharray="4 4" />}
      <polygon points={poly(scores)} fill="color-mix(in oklch, var(--brand), transparent 70%)" stroke="var(--brand)" strokeWidth={2} />
      {skills.map((s, i) => {
        const [x, y] = pt(i, 1.22);
        return (
          <text key={s} x={x} y={y} textAnchor="middle" dominantBaseline="middle" className="fill-[var(--fg)] text-[11px] font-semibold">
            {SKILL_PT[s] ?? s} {Math.round(scores[s] * 100)}%
          </text>
        );
      })}
    </svg>
  );
}
