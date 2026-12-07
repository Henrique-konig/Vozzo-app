export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-display text-xl font-extrabold tracking-tight ${className}`}>
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
        <defs>
          <linearGradient id="vz" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0" stopColor="var(--brand)" />
            <stop offset="1" stopColor="var(--fire-2)" />
          </linearGradient>
        </defs>
        <rect width="32" height="32" rx="9" fill="url(#vz)" />
        <path d="M8 10l8 13 8-13" fill="none" stroke="white" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      Vozzo
    </span>
  );
}
