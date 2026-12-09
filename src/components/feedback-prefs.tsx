"use client";
import { useEffect } from "react";
import { fx, setFxEnabled, type Fx } from "@/lib/sound";

/** Applies the user's "Sons e vibração" setting to every fx() call on the page. */
export function FeedbackPrefs({ on }: { on: boolean }) {
  useEffect(() => setFxEnabled(on), [on]);
  return null;
}

/** Plays one feedback sound when it mounts (a result reached right after finishing), then drops the
 *  query string so a reload or a shared link stays silent. */
export function PlayFx({ name, delay = 0 }: { name: Fx; delay?: number }) {
  useEffect(() => {
    history.replaceState(history.state, "", location.pathname);
    const t = setTimeout(() => fx(name), delay);
    return () => clearTimeout(t);
  }, [name, delay]);
  return null;
}
