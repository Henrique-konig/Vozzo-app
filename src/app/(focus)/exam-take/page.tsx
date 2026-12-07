import { ExamPlayer } from "@/components/lesson/exam-player";
import { getViewer } from "@/server/services/user";

export default async function ExamTakePage() {
  const v = await getViewer();
  return <ExamPlayer accent={v.user.accent} />;
}
