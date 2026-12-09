"use client";

/** Wraps a section so a soft brand glow follows the mouse (CSS in globals.css: .spotlight). */
export function Spotlight({ className = "", children }: { className?: string; children: React.ReactNode }) {
  return (
    <section
      className={`spotlight ${className}`}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
        e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
      }}
    >
      {children}
    </section>
  );
}
