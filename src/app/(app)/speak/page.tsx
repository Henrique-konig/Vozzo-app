import type { Metadata } from "next";
import { z } from "zod";
import { DEFAULT_COURSE } from "@/server/content";
import { speakingSentences } from "@/server/services/practice";
import { getViewer } from "@/server/services/user";
import { SpeakPractice } from "./speak-practice";

export const metadata: Metadata = { title: "Pronúncia" };

export default async function SpeakPage({ searchParams }: { searchParams: Promise<{ text?: string }> }) {
  const v = await getViewer();
  const custom = z.string().trim().min(1).max(300).safeParse((await searchParams).text);
  const sentences = await speakingSentences(v.user.id, DEFAULT_COURSE);
  const list = custom.success ? [{ itemId: undefined, text: custom.data, translation: "" }, ...sentences] : sentences;
  return (
    <div className="mx-auto grid max-w-2xl gap-6">
      <header>
        <h1 className="text-3xl font-bold">Pronúncia</h1>
        <p className="text-muted">Ouça, fale e veja palavra por palavra o que o reconhecimento de voz entendeu.</p>
      </header>
      <SpeakPractice sentences={list} accent={v.user.accent} />
    </div>
  );
}
