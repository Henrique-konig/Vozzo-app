"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Brain, Briefcase, CalendarCheck, FileText, GraduationCap, House, Mic, NotebookPen, Trophy, User, Users } from "lucide-react";
import { cn } from "@/lib/utils";

export function NavLinks({ variant, username }: { variant: "side" | "bottom"; username: string }) {
  const path = usePathname();
  const links = [
    { href: "/learn", label: "Aprender", icon: House },
    { href: "/tracks", label: "Profissão", icon: Briefcase },
    { href: "/review", label: "Revisão", icon: Brain },
    { href: "/exam", label: "Prova", icon: CalendarCheck },
    { href: "/people", label: "Pessoas", icon: Users, side: true },
    { href: "/achievements", label: "Conquistas", icon: Trophy, side: true },
    { href: "/memory", label: "Memória", icon: GraduationCap, side: true },
    { href: "/journal", label: "Diário", icon: NotebookPen, side: true },
    { href: "/speak", label: "Pronúncia", icon: Mic, side: true },
    { href: "/import", label: "Importar texto", icon: FileText, side: true },
    { href: `/profile/${username}`, label: "Perfil", icon: User },
  ].filter((l) => variant === "side" || !l.side);

  return (
    <ul className={cn(variant === "side" ? "grid gap-1" : "grid grid-cols-5")}>
      {links.map((l) => {
        const active = path === l.href || path.startsWith(`${l.href}/`);
        return (
          <li key={l.href}>
            <Link
              href={l.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-xl font-semibold transition-colors",
                variant === "side" ? "px-3 py-2.5 hover:bg-surface-2" : "flex-col gap-0.5 py-2 text-[11px]",
                active ? "text-brand" + (variant === "side" ? " bg-brand-soft" : "") : "text-muted",
              )}
            >
              <l.icon className="size-6" aria-hidden />
              {l.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
