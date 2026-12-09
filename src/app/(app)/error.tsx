"use client";
import { ErrorScreen } from "@/components/error-screen";

/** Inside the app shell: navigation stays usable. */
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  return <ErrorScreen error={error} retry={retry} />;
}
