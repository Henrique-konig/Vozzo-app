import { redirect } from "next/navigation";
import { getViewer } from "@/server/services/user";

export default async function FocusLayout({ children }: { children: React.ReactNode }) {
  const v = await getViewer();
  if (!v.user.onboarded) redirect("/onboarding");
  return <main>{children}</main>;
}
