import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors whitespace-nowrap",
  {
    variants: {
      variant: {
        default: "bg-[#EAECE2] text-[#374B3B]",
        forest: "bg-[#374B3B] text-[#FFFDF9]",
        sage: "bg-[#DFEBC3] text-[#252A24]",
        sand: "bg-[#EDDBCB] text-[#252A24]",
        outline: "border border-[#DDD9CE] text-[#666C61] bg-[#FFFDF9]",
        danger: "bg-[#F8E7E4] text-[#9B3F36]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
