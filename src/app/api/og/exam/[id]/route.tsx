import { ImageResponse } from "next/og";
import { db } from "@/server/db";
import { getSession } from "@/server/auth";

const SKILL_PT: Record<string, string> = { VOCABULARY: "Vocabulário", GRAMMAR: "Gramática", READING: "Leitura", LISTENING: "Escuta", WRITING: "Escrita", SPEAKING: "Fala" };

/** D3 — shareable result card (1080×1350, stories/LinkedIn friendly). Owner only, or public profiles. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const exam = await db.examAttempt.findUnique({ where: { id }, include: { user: { include: { streak: true } } } });
  const session = await getSession();
  if (!exam?.finishedAt || (!exam.user.isPublic && session?.user.id !== exam.userId)) return new Response("Not found", { status: 404 });
  const skills = Object.entries((exam.skillScores ?? {}) as Record<string, number>);
  const score = Math.round((exam.score ?? 0) * 100);

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", padding: 90, color: "white", background: "linear-gradient(160deg,#5b3df5 0%,#8b3fd9 50%,#ff6a3d 100%)", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", fontSize: 44, fontWeight: 800 }}>Vozzo · Prova semanal</div>
        <div style={{ display: "flex", fontSize: 32, opacity: 0.85, marginTop: 8 }}>@{exam.user.username} · {exam.isoWeek}</div>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 40, marginTop: 80 }}>
          <div style={{ display: "flex", fontSize: 240, fontWeight: 800, lineHeight: 1 }}>{score}%</div>
          <div style={{ display: "flex", flexDirection: "column", marginBottom: 30 }}>
            <div style={{ display: "flex", fontSize: 36, opacity: 0.85 }}>nível</div>
            <div style={{ display: "flex", fontSize: 110, fontWeight: 800 }}>{exam.levelAfter}</div>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 22, marginTop: 70 }}>
          {skills.map(([k, v]) => (
            <div key={k} style={{ display: "flex", alignItems: "center", gap: 24 }}>
              <div style={{ display: "flex", width: 260, fontSize: 34 }}>{SKILL_PT[k] ?? k}</div>
              <div style={{ display: "flex", flex: 1, height: 26, borderRadius: 13, background: "rgba(255,255,255,0.25)" }}>
                <div style={{ display: "flex", width: `${Math.round(v * 100)}%`, height: 26, borderRadius: 13, background: "white" }} />
              </div>
              <div style={{ display: "flex", width: 100, fontSize: 34, justifyContent: "flex-end" }}>{Math.round(v * 100)}%</div>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", marginTop: "auto", fontSize: 38 }}>Sequência: {exam.user.streak?.current ?? 0} dias</div>
      </div>
    ),
    { width: 1080, height: 1350 },
  );
}
