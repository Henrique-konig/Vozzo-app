import { redirect } from "next/navigation";
import { getViewer } from "@/server/services/user";
import { Onboarding } from "./onboarding";

export default async function OnboardingPage() {
  const v = await getViewer();
  if (v.user.onboarded) redirect("/learn");
  return <Onboarding name={v.user.name.split(" ")[0]} />;
}
