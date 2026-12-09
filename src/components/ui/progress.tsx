import { cn } from "@/lib/utils";

export function Progress({ value, className, barClassName }: { value: number; className?: string; barClassName?: string }) {
  return (
    <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value)} className={cn("h-3 w-full overflow-hidden rounded-full bg-surface-2", className)}>
      <div className={cn("fill-in relative h-full overflow-hidden rounded-full bg-brand", barClassName)} style={{ width: `${Math.min(100, Math.max(0, value))}%` }}>
        <span aria-hidden className="absolute inset-x-2 top-[3px] h-1/4 rounded-full bg-white/35" />
        <span aria-hidden className="absolute inset-y-0 -left-1/2 w-1/2 animate-shine bg-linear-to-r from-transparent via-white/40 to-transparent" />
      </div>
    </div>
  );
}
