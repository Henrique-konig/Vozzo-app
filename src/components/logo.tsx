/** Mark painted with CSS (not an SVG gradient id): the id clashed when one copy sat in the hidden desktop sidebar. */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-display text-xl font-extrabold tracking-tight ${className}`}>
      <span aria-hidden className="grid size-8 place-items-center rounded-[9px] bg-gradient-to-br from-brand to-fire-2">
        <svg viewBox="0 0 32 32" className="size-8">
          <path d="M8 10l8 13 8-13" fill="none" stroke="white" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      Vozzo
    </span>
  );
}
