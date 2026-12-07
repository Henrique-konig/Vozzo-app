import { cn } from "@/lib/utils";

/** Photo when available, otherwise a deterministic gradient with initials (generated locally, no service). */
export function Avatar({ name, src, size = 40, className }: { name: string; src?: string | null; size?: number; className?: string }) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" width={size} height={size} className={cn("rounded-full object-cover", className)} referrerPolicy="no-referrer" />;
  }
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 360;
  const initials = name.split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase() || "?";
  return (
    <span
      aria-hidden
      className={cn("inline-flex items-center justify-center rounded-full font-bold text-white", className)}
      style={{ width: size, height: size, fontSize: size * 0.4, background: `linear-gradient(135deg, oklch(0.65 0.2 ${h}), oklch(0.55 0.22 ${(h + 60) % 360}))` }}
    >
      {initials}
    </span>
  );
}
