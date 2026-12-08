import * as Icons from "lucide-react";
import { cn } from "@/lib/utils";

export const TIER_GRADIENT = { bronze: "from-[#c98a5a] to-[#8a5a3a]", silver: "from-[#d6dbe4] to-[#8d96a8]", gold: "from-[#ffd35c] to-[#e09b1a]", legendary: "from-brand to-fire-2" } as const;
export const TIER_PT = { bronze: "Bronze", silver: "Prata", gold: "Ouro", legendary: "Lendária" } as const;
export type TierName = keyof typeof TIER_GRADIENT;

/** Lucide icon by kebab-case name ("flame", "book-open"), Award when unknown. */
export function AchievementIcon({ name, className }: { name: string; className?: string }) {
  const key = name.split("-").map((p) => p[0].toUpperCase() + p.slice(1)).join("") as keyof typeof Icons;
  const C = (Icons[key] ?? Icons.Award) as React.ComponentType<{ className?: string }>;
  return <C className={className} />;
}

export function AchievementBadge({ icon, tier, done = true, hidden = false, className }: { icon: string; tier: TierName; done?: boolean; hidden?: boolean; className?: string }) {
  return (
    <span className={cn("grid size-16 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-sm", done ? TIER_GRADIENT[tier] : "from-surface-2 to-border text-muted grayscale", className)}>
      {hidden ? <Icons.HelpCircle className="size-1/2" /> : <AchievementIcon name={icon} className="size-1/2" />}
    </span>
  );
}
