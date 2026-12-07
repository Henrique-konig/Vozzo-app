"use client";
import { useOptimistic, useTransition } from "react";
import { UserCheck, UserPlus } from "lucide-react";
import { Button } from "../ui/button";
import { followAction } from "@/server/actions/social";

/** Optimistic follow/unfollow. */
export function FollowButton({ userId, following }: { userId: string; following: boolean }) {
  const [state, setState] = useOptimistic(following);
  const [, start] = useTransition();
  return (
    <Button
      size="sm"
      variant={state ? "outline" : "primary"}
      aria-pressed={state}
      onClick={() =>
        start(async () => {
          setState(!state);
          await followAction(userId, !state);
        })
      }
    >
      {state ? <UserCheck className="size-4" /> : <UserPlus className="size-4" />}
      {state ? "Seguindo" : "Seguir"}
    </Button>
  );
}
