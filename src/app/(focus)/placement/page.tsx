import { PlacementPlayer } from "@/components/lesson/exam-player";
import { getViewer } from "@/server/services/user";

export default async function PlacementPage() {
  const v = await getViewer();
  return <PlacementPlayer accent={v.user.accent} />;
}
