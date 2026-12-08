import { LessonPlayer } from "@/components/lesson/player";
import { getViewer } from "@/server/services/user";

/** Review session: only due cards (SRS). */
export default async function PracticePage() {
  const v = await getViewer();
  return <LessonPlayer start={{ kind: "review" }} accent={v.accent} soundOn={v.user.soundOn} backTo="/review" />;
}
