"use client";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { ACCENT_LABELS, GOALS, TRACK_LABELS } from "@/lib/tracks";
import { updateProfileAction, type ProfileInput } from "@/server/actions/settings";

const field = "grid gap-1 text-sm font-semibold";
const select = "h-11 rounded-xl border-2 border-border bg-surface px-3 text-base";

export function SettingsForm({ initial }: { initial: ProfileInput }) {
  const [f, setF] = useState(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const set = <K extends keyof ProfileInput>(k: K, v: ProfileInput[K]) => setF({ ...f, [k]: v });
  const zones = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : [f.timezone];

  return (
    <form
      className="grid gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await updateProfileAction(f);
          setMsg(r.ok ? { ok: true, text: "Salvo!" } : { ok: false, text: r.error });
        });
      }}
    >
      <Card className="grid gap-4">
        <h2 className="text-lg font-bold">Perfil</h2>
        <label className={field}>Nome<Input value={f.name} maxLength={50} onChange={(e) => set("name", e.target.value)} required /></label>
        <label className={field}>
          Usuário
          <Input value={f.username} pattern="[a-z0-9_]{3,20}" title="3–20 letras minúsculas, números ou _" onChange={(e) => set("username", e.target.value.toLowerCase())} required />
        </label>
        <label className={field}>Bio<Textarea rows={2} maxLength={160} value={f.bio ?? ""} onChange={(e) => set("bio", e.target.value)} /></label>
        <label className="flex items-center gap-3 text-sm font-semibold">
          <input type="checkbox" className="size-5 accent-[var(--brand)]" checked={f.isPublic} onChange={(e) => set("isPublic", e.target.checked)} />
          Perfil público (outras pessoas veem seu progresso)
        </label>
      </Card>

      <Card className="grid gap-4">
        <h2 className="text-lg font-bold">Estudo</h2>
        <label className={field}>
          Meta diária
          <select className={select} value={f.dailyXpGoal} onChange={(e) => set("dailyXpGoal", Number(e.target.value))}>
            {GOALS.map((g) => <option key={g.xp} value={g.xp}>{g.label} — {g.xp} XP ({g.hint})</option>)}
          </select>
        </label>
        <label className={field}>
          Objetivo
          <select className={select} value={f.goal ?? ""} onChange={(e) => set("goal", (e.target.value || null) as ProfileInput["goal"])}>
            <option value="">Geral</option>
            {Object.entries(TRACK_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label className={field}>
          Sotaque dos áudios
          <select className={select} value={f.accent} onChange={(e) => set("accent", e.target.value as ProfileInput["accent"])}>
            {Object.entries(ACCENT_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label className={field}>
          Fuso horário
          <select className={select} value={f.timezone} onChange={(e) => set("timezone", e.target.value)}>
            {zones.map((z) => <option key={z}>{z}</option>)}
          </select>
        </label>
        <label className={field}>
          Lembrete diário
          <select className={select} value={f.reminderHour ?? ""} onChange={(e) => set("reminderHour", e.target.value === "" ? null : Number(e.target.value))}>
            <option value="">Só o aviso de sequência em risco (20h)</option>
            {Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{String(h).padStart(2, "0")}:00</option>)}
          </select>
        </label>
        <label className="flex items-center gap-3 text-sm font-semibold">
          <input type="checkbox" className="size-5 accent-[var(--brand)]" checked={f.soundOn} onChange={(e) => set("soundOn", e.target.checked)} />
          Sons de acerto e erro
        </label>
      </Card>

      <div className="flex items-center gap-4">
        <Button type="submit" disabled={pending}>{pending ? "Salvando…" : "Salvar"}</Button>
        {msg && <p role="status" className={msg.ok ? "text-success" : "text-danger"}>{msg.text}</p>}
      </div>
    </form>
  );
}
