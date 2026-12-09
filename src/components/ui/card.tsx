import { cn } from "@/lib/utils";

export function Card({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("reveal rounded-3xl border border-border bg-surface p-6 shadow-card md:p-8", className)} {...props} />;
}
