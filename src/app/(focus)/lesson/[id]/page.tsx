import { notFound } from "next/navigation";
import { LessonPlayer } from "@/components/lesson/player";
import { getLesson, trackOf } from "@/server/content";
import { getViewer } from "@/server/services/user";

export default async function LessonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!getLesson(id)) notFound();
  const v = await getViewer();
  const track = trackOf(id);
  return <LessonPlayer start={{ kind: "lesson", lessonId: id }} accent={v.accent} soundOn={v.user.soundOn} backTo={track ? `/tracks/${track}` : "/learn"} />;
}
