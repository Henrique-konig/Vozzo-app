"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/utils";
import { AchievementBadge, TIER_PT, type TierName } from "./achievement-badge";

type Badge = { id: string; title: string; description: string; icon: string; tier: TierName };

/** Unlocked achievements as a shelf of badges; tapping one shows what it was for. */
export function BadgeShelf({ badges }: { badges: Badge[] }) {
  const [openId, setOpenId] = useState<string | null>(badges[0]?.id ?? null);
  const open = badges.find((b) => b.id === openId);
  return (
    <div className="grid gap-5">
      <ul className="flex flex-wrap gap-3">
        {badges.map((b, i) => (
          <li key={b.id}>
            <motion.button
              type="button"
              onClick={() => setOpenId(b.id)}
              aria-pressed={b.id === openId}
              aria-label={b.title}
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: i * 0.04, type: "spring", stiffness: 400, damping: 20 }}
              whileHover={{ y: -4, rotate: -4 }}
              whileTap={{ scale: 0.92 }}
              className={cn("rounded-2xl outline-none ring-offset-2 ring-offset-surface transition-shadow focus-visible:ring-2 focus-visible:ring-brand", b.id === openId && "ring-2 ring-brand")}
            >
              <AchievementBadge icon={b.icon} tier={b.tier} className="size-14 md:size-16" />
            </motion.button>
          </li>
        ))}
      </ul>
      <AnimatePresence mode="wait">
        {open && (
          <motion.div key={open.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18 }} className="flex items-center gap-4 rounded-2xl bg-surface-2 p-4">
            <div className="min-w-0">
              <p className="font-display text-lg font-extrabold">{open.title}</p>
              <p className="text-sm text-muted">{open.description}</p>
            </div>
            <span className="ml-auto shrink-0 rounded-full bg-surface px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-muted">{TIER_PT[open.tier]}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
