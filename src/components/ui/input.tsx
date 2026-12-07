import { cn } from "@/lib/utils";

export function Input({ className, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      className={cn("h-11 w-full rounded-xl border-2 border-border bg-surface px-4 text-base outline-none transition-colors placeholder:text-muted focus:border-brand", className)}
      {...props}
    />
  );
}

export function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn("w-full rounded-xl border-2 border-border bg-surface p-4 text-base outline-none transition-colors placeholder:text-muted focus:border-brand", className)}
      {...props}
    />
  );
}
