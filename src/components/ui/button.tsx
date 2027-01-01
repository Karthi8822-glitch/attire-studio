"use client";

import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#374B3B]/40 disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        default: "bg-[#374B3B] text-[#FFFDF9] hover:bg-[#2C3C2F]",
        secondary: "bg-[#EDDBCB] text-[#252A24] hover:bg-[#E4CEBA]",
        accent: "bg-[#DFEBC3] text-[#252A24] hover:bg-[#D2E2AD]",
        outline: "border border-[#DDD9CE] bg-[#FFFDF9] text-[#252A24] hover:bg-[#F1EDE4]",
        ghost: "text-[#374B3B] hover:bg-[#EAE7DC]",
        danger: "border border-[#E4C2BE] bg-[#FBF2F1] text-[#9B3F36] hover:bg-[#F5E2DF]",
        link: "text-[#374B3B] underline-offset-4 hover:underline p-0 h-auto",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-12 rounded-xl px-6 text-sm",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
