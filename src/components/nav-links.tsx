"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { motion } from "motion/react";
import { Brain, Briefcase, CalendarCheck, FileText, GraduationCap, House, LayoutGrid, Mic, NotebookPen, Settings, Trophy, User, Users, X } from "lucide-react";
import { cn } from "@/lib/utils";

type Item = { href: string; label: string; icon: typeof House; bottom?: true };

function items(username: string): Item[] {
  return [
    { href: "/learn", label: "Aprender", icon: House, bottom: true },
    { href: "/tracks", label: "Profissão", icon: Briefcase, bottom: true },
    { href: "/review", label: "Revisão", icon: Brain, bottom: true },
    { href: "/exam", label: "Prova", icon: CalendarCheck },
    { href: "/people", label: "Pessoas", icon: Users },
    { href: "/achievements", label: "Conquistas", icon: Trophy },
    { href: "/memory", label: "Memória", icon: GraduationCap },
    { href: "/journal", label: "Diário", icon: NotebookPen },
    { href: "/speak", label: "Pronúncia", icon: Mic },
    { href: "/import", label: "Importar texto", icon: FileText },
    { href: `/profile/${username}`, label: "Perfil", icon: User, bottom: true },
  ];
}

const isActive = (path: string, href: string) => path === href || path.startsWith(`${href}/`);

function Indicator({ active, variant }: { active: boolean; variant: "side" | "bottom" }) {
  if (!active) return null;
  return (
    <motion.span
      layoutId={`nav-${variant}`}
      aria-hidden
      className={variant === "side" ? "absolute inset-0 rounded-xl bg-brand-soft" : "absolute inset-x-4 top-0 h-1 rounded-b-full bg-brand"}
      transition={{ type: "spring", stiffness: 500, damping: 35 }}
    />
  );
}

function Bounce({ active, children }: { active: boolean; children: React.ReactNode }) {
  return (
    <motion.span className="relative" whileTap={{ scale: 0.85 }} animate={active ? { y: [0, -4, 0] } : { y: 0 }} transition={{ duration: 0.35 }}>
      {children}
    </motion.span>
  );
}

export function NavLinks({ variant, username }: { variant: "side" | "bottom"; username: string }) {
  const path = usePathname();
  const all = items(username);

  if (variant === "side") {
    return (
      <ul className="grid gap-1">
        {all.map((l) => {
          const active = isActive(path, l.href);
          return (
            <li key={l.href}>
              <Link href={l.href} aria-current={active ? "page" : undefined} className={cn("relative flex items-center gap-3 rounded-xl px-3 py-2.5 font-semibold transition-colors hover:bg-surface-2", active ? "text-brand" : "text-muted")}>
                <Indicator active={active} variant="side" />
                <Bounce active={active}><l.icon className="size-6" aria-hidden /></Bounce>
                <span className="relative">{l.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    );
  }

  const main = all.filter((l) => l.bottom);
  const more = all.filter((l) => !l.bottom);
  return (
    <ul className="grid grid-cols-5">
      {main.slice(0, 3).map((l) => <BottomLink key={l.href} item={l} active={isActive(path, l.href)} />)}
      <li>
        <MoreMenu items={more} active={more.some((l) => isActive(path, l.href)) || isActive(path, "/settings")} path={path} />
      </li>
      <BottomLink item={main[3]} active={isActive(path, main[3].href)} />
    </ul>
  );
}

const bottomClass = "relative flex w-full flex-col items-center gap-0.5 rounded-xl py-2 text-[11px] font-semibold transition-colors";

function BottomLink({ item, active }: { item: Item; active: boolean }) {
  return (
    <li>
      <Link href={item.href} aria-current={active ? "page" : undefined} className={cn(bottomClass, active ? "text-brand" : "text-muted")}>
        <Indicator active={active} variant="bottom" />
        <Bounce active={active}><item.icon className="size-6" aria-hidden /></Bounce>
        <span className="relative">{item.label}</span>
      </Link>
    </li>
  );
}

/** "Mais" tab: a bottom sheet (native <dialog>: focus trap, Esc and back-drop come free) with every other page. */
function MoreMenu({ items, active, path }: { items: Item[]; active: boolean; path: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const close = () => ref.current?.close();
  const all = [...items, { href: "/settings", label: "Ajustes", icon: Settings }];
  return (
    <>
      <button type="button" onClick={() => ref.current?.showModal()} aria-haspopup="dialog" className={cn(bottomClass, active ? "text-brand" : "text-muted")}>
        <Indicator active={active} variant="bottom" />
        <Bounce active={active}><LayoutGrid className="size-6" aria-hidden /></Bounce>
        <span className="relative">Mais</span>
      </button>
      <dialog
        ref={ref}
        aria-label="Mais páginas"
        onClick={(e) => e.target === ref.current && close()}
        className="more-sheet mt-auto mb-0 w-full max-w-none rounded-t-3xl border border-border bg-surface p-0 text-fg backdrop:bg-black/50"
      >
        <div className="grid gap-4 px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <div className="flex items-center justify-between">
            <span aria-hidden className="mx-auto h-1.5 w-12 rounded-full bg-border" />
          </div>
          <div className="flex items-center justify-between">
            <p className="font-display text-lg font-extrabold">Mais</p>
            <button type="button" onClick={close} aria-label="Fechar" className="rounded-full p-2 text-muted hover:bg-surface-2">
              <X className="size-5" />
            </button>
          </div>
          <ul className="grid grid-cols-3 gap-2">
            {all.map((l) => {
              const on = isActive(path, l.href);
              return (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    onClick={close}
                    aria-current={on ? "page" : undefined}
                    className={cn("grid justify-items-center gap-2 rounded-2xl p-3 text-center text-sm font-semibold transition-colors", on ? "bg-brand-soft text-brand" : "bg-surface-2 text-fg hover:text-brand")}
                  >
                    <l.icon className="size-6" aria-hidden />
                    {l.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </dialog>
    </>
  );
}
