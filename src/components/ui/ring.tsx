import { cn } from "@/lib/utils";

/** Circular progress (0–100) with brand gradient; children sit in the middle. */
export function Ring({ value, size = 56, stroke = 6, className, children }: { value: number; size?: number; stroke?: number; className?: string; children?: React.ReactNode }) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className={cn("relative shrink-0", className)} style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="size-full -rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-2)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--brand)" strokeWidth={stroke} strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={circ * (1 - v / 100)} />
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">{children}</div>
    </div>
  );
}

/** How hard a text is to read, from the share of known words. */
export function readability(pct: number) {
  if (pct >= 95) return { label: "Leitura confortável", tone: "text-success" };
  if (pct >= 80) return { label: "Bom desafio", tone: "text-brand" };
  return { label: "Difícil: leia com calma", tone: "text-danger" };
}
