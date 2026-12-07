import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-[transform,background-color,box-shadow,opacity] duration-150 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 select-none",
  {
    variants: {
      variant: {
        primary: "bg-brand text-brand-fg shadow-[0_4px_0_0_color-mix(in_oklch,var(--brand),black_25%)] hover:brightness-110 active:shadow-none active:translate-y-[2px]",
        success: "bg-success text-white shadow-[0_4px_0_0_color-mix(in_oklch,var(--success),black_25%)] active:shadow-none active:translate-y-[2px]",
        danger: "bg-danger text-white shadow-[0_4px_0_0_color-mix(in_oklch,var(--danger),black_25%)] active:shadow-none active:translate-y-[2px]",
        outline: "border-2 border-border bg-surface hover:bg-surface-2",
        ghost: "hover:bg-surface-2",
      },
      size: { sm: "h-9 px-3 text-sm", md: "h-11 px-5", lg: "h-14 px-7 text-lg", icon: "size-10" },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export function Button({ className, variant, size, ...props }: React.ComponentProps<"button"> & VariantProps<typeof buttonVariants>) {
  return <button className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
