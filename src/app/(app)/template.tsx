import { ViewTransition } from "react";

/** Re-mounts on every navigation: the old screen fades out and the new one rises in (View Transitions).
 *  Browsers without the API get the CSS `page-rise` fallback instead. */
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="page-in" exit="page-out" default="none">
      <div className="page-rise">{children}</div>
    </ViewTransition>
  );
}
