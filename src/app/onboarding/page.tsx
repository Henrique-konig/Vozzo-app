import { redirect } from "next/navigation";
import { getViewer } from "@/server/services/user";
import { Onboarding } from "./onboarding";
import { COURSE_IDS } from "@/lib/courses";
import { content } from "@/server/content";

export default async function OnboardingPage() {
  const v = await getViewer();
  if (v.user.onboarded) redirect("/learn");
  return <Onboarding name={v.user.name.split(" ")[0]} courses={COURSE_IDS.filter((c) => content.courses[c])} />;
}
