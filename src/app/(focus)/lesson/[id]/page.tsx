import { notFound } from "next/navigation";
import { LessonPlayer } from "@/components/lesson/player";
import { getLesson } from "@/server/content";
import { getViewer } from "@/server/services/user";

export default async function LessonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!getLesson(id)) notFound();
  const v = await getViewer();
  return <LessonPlayer start={{ kind: "lesson", lessonId: id }} accent={v.user.accent} soundOn={v.user.soundOn} />;
}
