import type { Correction } from "@/server/domain/journal";

/** The learner's own text with each correction marked in place: what they wrote struck out, the fix right after it. */
export function InlineDiff({ text, fixes, lang }: { text: string; fixes: Correction[]; lang: string }) {
  const parts: React.ReactNode[] = [];
  let cursor = 0;
  [...fixes]
    .sort((a, b) => a.offset - b.offset)
    .forEach((f, i) => {
      if (f.offset < cursor) return; // overlapping matches: keep the first
      parts.push(text.slice(cursor, f.offset));
      parts.push(
        <span key={i} className="whitespace-nowrap">
          <del className="rounded bg-danger-soft px-0.5 text-danger decoration-2">{text.slice(f.offset, f.offset + f.length)}</del>
          <ins className="ml-0.5 rounded bg-success-soft px-0.5 font-semibold text-success no-underline">{f.to}</ins>
          <sup className="ml-0.5 text-[10px] font-bold text-muted">{i + 1}</sup>
        </span>,
      );
      cursor = f.offset + f.length;
    });
  parts.push(text.slice(cursor));
  return (
    <p className="text-lg leading-loose" lang={lang}>
      {parts}
    </p>
  );
}

export function FixList({ fixes }: { fixes: Correction[] }) {
  return (
    <ol className="grid gap-2">
      {[...fixes].sort((a, b) => a.offset - b.offset).map((f, i) => (
        <li key={f.offset} className="grid grid-cols-[1.5rem_1fr] gap-2 text-sm">
          <span className="grid size-6 place-items-center rounded-full bg-surface-2 text-xs font-bold text-muted">{i + 1}</span>
          <span>
            <del className="text-danger">{f.from}</del> → <ins className="font-semibold text-success no-underline">{f.to}</ins>
            <span className="block text-muted">{f.explanation}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
