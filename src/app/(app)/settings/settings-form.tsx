"use client";
import { useEffect, useState, useSyncExternalStore, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Bell, BookOpen, Check, Globe, LocateFixed, UserRound, Volume2 } from "lucide-react";
import { SayWord } from "@/components/say-word";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { GOALS, TRACK_LABELS } from "@/lib/tracks";
import { fx, setFxEnabled } from "@/lib/sound";
import { cn } from "@/lib/utils";
import { updateProfileAction, type ProfileInput } from "@/server/actions/settings";

const field = "grid gap-1 text-sm font-semibold";
const select = "h-11 rounded-xl border-2 border-border bg-surface px-3 text-base font-normal";
const noop = () => () => {};
const SAMPLE: Record<string, string> = { en: "Hello! How are you today?", de: "Hallo! Wie geht es dir heute?" };

function Section({ icon: Icon, title, hint, children }: { icon: typeof Bell; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-5 rounded-3xl border border-border bg-surface p-6 shadow-card md:p-8">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-content-center rounded-2xl bg-brand-soft text-brand">
          <Icon className="size-5" aria-hidden />
        </span>
        <div>
          <h2 className="text-lg font-bold">{title}</h2>
          {hint && <p className="text-sm text-muted">{hint}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

/** Native checkbox styled as a switch. */
function Switch({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <label className="relative flex cursor-pointer items-center justify-between gap-4">
      <span>
        <span className="block text-sm font-semibold">{label}</span>
        {hint && <span className="block text-sm text-muted">{hint}</span>}
      </span>
      <input
        type="checkbox"
        role="switch"
        className="peer sr-only"
        checked={checked}
        onChange={(e) => {
          onChange(e.target.checked);
          fx(e.target.checked ? "toggleOn" : "toggleOff");
        }}
      />
      <span aria-hidden className="relative h-7 w-12 shrink-0 rounded-full bg-surface-2 transition-colors peer-checked:bg-brand peer-focus-visible:ring-2 peer-focus-visible:ring-brand peer-focus-visible:ring-offset-2 after:absolute after:left-1 after:top-1 after:size-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5" />
    </label>
  );
}

export function SettingsForm({ initial, accents, lang, reminders }: { initial: ProfileInput; accents: Record<string, string>; lang: string; reminders?: React.ReactNode }) {
  const [saved, setSaved] = useState(initial);
  const [f, setF] = useState(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const set = <K extends keyof ProfileInput>(k: K, v: ProfileInput[K]) => {
    setMsg(null);
    setF((cur) => ({ ...cur, [k]: v }));
  };
  const dirty = JSON.stringify(f) !== JSON.stringify(saved);
  // The sound switch previews at once; leaving without saving restores the saved choice.
  useEffect(() => () => setFxEnabled(saved.soundOn), [saved.soundOn]);
  const zones = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : [f.timezone];
  const deviceZone = useSyncExternalStore(noop, () => Intl.DateTimeFormat().resolvedOptions().timeZone, () => null);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  return (
    <form
      className="grid gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await updateProfileAction(f);
          if (r.ok) setSaved(f);
          setMsg(r.ok ? { ok: true, text: "Alterações salvas" } : { ok: false, text: r.error });
        });
      }}
    >
      <Section icon={UserRound} title="Perfil" hint="O que outras pessoas veem quando abrem seu perfil.">
        <label className={field}>
          Nome
          <Input value={f.name} maxLength={50} onChange={(e) => set("name", e.target.value)} required />
        </label>
        <label className={field}>
          Usuário
          <div className="flex items-center rounded-xl border-2 border-border bg-surface focus-within:border-brand">
            <span className="pl-3 text-muted" aria-hidden>@</span>
            <input
              className="h-11 min-w-0 flex-1 bg-transparent px-1 text-base font-normal outline-none"
              value={f.username}
              pattern="[a-z0-9_]{3,20}"
              title="3–20 letras minúsculas, números ou _"
              onChange={(e) => set("username", e.target.value.toLowerCase())}
              required
            />
          </div>
          <span className="text-xs font-normal text-muted">Seu perfil fica em /profile/{f.username || "…"}</span>
        </label>
        <label className={field}>
          Bio
          <Textarea rows={2} maxLength={160} value={f.bio ?? ""} onChange={(e) => set("bio", e.target.value)} placeholder="Ex.: Estudando para uma viagem a Londres" />
          <span className="text-right text-xs font-normal text-muted tabular-nums">{(f.bio ?? "").length}/160</span>
        </label>
        <Switch checked={f.isPublic} onChange={(v) => set("isPublic", v)} label="Perfil público" hint="Outras pessoas veem seu progresso e podem te seguir." />
      </Section>

      <Section icon={BookOpen} title="Estudo">
        <fieldset className="grid gap-2">
          <legend className="mb-2 text-sm font-semibold">Meta diária</legend>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
            {GOALS.map((g) => (
              <label
                key={g.xp}
                className={cn(
                  "relative grid cursor-pointer gap-0.5 rounded-2xl border-2 p-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand",
                  f.dailyXpGoal === g.xp ? "border-brand bg-brand-soft" : "border-border hover:bg-surface-2",
                )}
              >
                <input type="radio" name="goal-xp" className="sr-only" checked={f.dailyXpGoal === g.xp} onChange={() => set("dailyXpGoal", g.xp)} />
                <span className="font-bold">{g.label}</span>
                <span className="text-sm tabular-nums">{g.xp} XP</span>
                <span className="text-xs text-muted">{g.hint}</span>
                {f.dailyXpGoal === g.xp && <Check className="absolute right-2 top-2 size-4 text-brand" aria-hidden />}
              </label>
            ))}
          </div>
        </fieldset>
        <label className={field}>
          Objetivo
          <select className={select} value={f.goal ?? ""} onChange={(e) => set("goal", (e.target.value || null) as ProfileInput["goal"])}>
            <option value="">Geral</option>
            {Object.entries(TRACK_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <fieldset className="grid gap-2">
          <legend className="mb-2 text-sm font-semibold">Sotaque dos áudios</legend>
          <div className="flex flex-wrap gap-2">
            {Object.entries(accents).map(([k, v]) => (
              <div key={k} className={cn("flex items-center rounded-full border-2 transition-colors", f.accent === k ? "border-brand bg-brand-soft" : "border-border")}>
                <label className="relative cursor-pointer py-2 pl-4 pr-1 text-sm font-semibold has-[:focus-visible]:underline">
                  <input type="radio" name="accent" className="sr-only" checked={f.accent === k} onChange={() => set("accent", k)} />
                  {v}
                </label>
                <SayWord word={SAMPLE[lang] ?? SAMPLE.en} accent={k} label={`exemplo ${v}`} className="mr-1 rounded-full p-1.5 text-muted hover:text-brand">
                  <Volume2 className="size-4" aria-hidden />
                </SayWord>
              </div>
            ))}
          </div>
        </fieldset>
        <Switch
          checked={f.soundOn}
          onChange={(v) => {
            setFxEnabled(v); // preview right away; the saved value comes back when leaving the page
            set("soundOn", v);
          }}
          label="Sons e vibração"
          hint="Acertos, erros, conquistas e níveis. A vibração só funciona em celulares Android."
        />
      </Section>

      <Section icon={Bell} title="Lembretes" hint="Um empurrãozinho para não perder a sequência.">
        <label className={field}>
          Horário do lembrete diário
          <select className={select} value={f.reminderHour ?? ""} onChange={(e) => set("reminderHour", e.target.value === "" ? null : Number(e.target.value))}>
            <option value="">Só o aviso de sequência em risco (20h)</option>
            {Array.from({ length: 24 }, (_, h) => (
              <option key={h} value={h}>
                {String(h).padStart(2, "0")}:00
              </option>
            ))}
          </select>
        </label>
        {reminders}
      </Section>

      <Section icon={Globe} title="Região" hint="Define quando o seu dia vira, para a sequência e as metas.">
        <label className={field}>
          Fuso horário
          <select className={select} value={f.timezone} onChange={(e) => set("timezone", e.target.value)}>
            {zones.map((z) => (
              <option key={z}>{z}</option>
            ))}
          </select>
        </label>
        {deviceZone && deviceZone !== f.timezone && zones.includes(deviceZone) && (
          <button type="button" onClick={() => set("timezone", deviceZone)} className="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-brand hover:underline">
            <LocateFixed className="size-4" aria-hidden /> Usar o fuso deste aparelho ({deviceZone})
          </button>
        )}
      </Section>

      <div className="sticky bottom-24 z-20 md:bottom-6">
        <AnimatePresence>
          {(dirty || msg) && (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 16 }}
              className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface/95 p-3 pl-5 shadow-card backdrop-blur"
            >
              <p role="status" className={cn("text-sm font-semibold", msg ? (msg.ok ? "text-success" : "text-danger") : "text-muted")}>
                {msg?.text ?? "Você tem alterações não salvas"}
              </p>
              {dirty && (
                <div className="flex shrink-0 gap-2">
                  <Button type="button" variant="ghost" size="sm" onClick={() => { setF(saved); setMsg(null); }} disabled={pending}>
                    Desfazer
                  </Button>
                  <Button type="submit" size="sm" disabled={pending}>
                    {pending ? "Salvando…" : "Salvar"}
                  </Button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </form>
  );
}
