import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

// Botões ZFORCE: cantos suaves, brilho interno sutil, leve "flutuar" no hover
// e um aperto rápido ao tocar. Só cor sólida (sem imagem de fundo), para que
// classes como `bg-...` passadas por fora continuem funcionando.
const buttonVariants = cva(
  [
    "group/btn relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold tracking-tight",
    "ring-offset-background transition-[color,background-color,border-color,box-shadow,transform] duration-200 ease-out",
    "active:scale-[0.97] active:duration-75",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70 focus-visible:ring-offset-2",
    "disabled:pointer-events-none disabled:opacity-45 disabled:shadow-none",
    "[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:transition-transform [&_svg]:duration-200",
  ].join(" "),
  {
    variants: {
      variant: {
        default: [
          "bg-primary text-primary-foreground",
          "shadow-[inset_0_1px_0_hsl(0_0%_100%/0.22),0_1px_2px_hsl(var(--primary)/0.35),0_4px_14px_-6px_hsl(var(--primary)/0.6)]",
          "hover:-translate-y-px hover:bg-primary/95",
          "hover:shadow-[inset_0_1px_0_hsl(0_0%_100%/0.28),0_2px_4px_hsl(var(--primary)/0.35),0_10px_24px_-8px_hsl(var(--brand-pink)/0.7)]",
        ].join(" "),
        destructive: [
          "bg-destructive text-destructive-foreground",
          "shadow-[inset_0_1px_0_hsl(0_0%_100%/0.2),0_4px_14px_-6px_hsl(var(--destructive)/0.6)]",
          "hover:-translate-y-px hover:bg-destructive/95 hover:shadow-[inset_0_1px_0_hsl(0_0%_100%/0.25),0_10px_22px_-8px_hsl(var(--destructive)/0.75)]",
        ].join(" "),
        outline: [
          "border border-border/80 bg-card/60 text-foreground backdrop-blur-sm",
          "shadow-[inset_0_1px_0_hsl(0_0%_100%/0.04)]",
          "hover:border-primary/60 hover:bg-primary/10 hover:text-foreground hover:shadow-[0_0_0_3px_hsl(var(--primary)/0.12)]",
        ].join(" "),
        secondary: [
          "bg-secondary text-secondary-foreground",
          "shadow-[inset_0_1px_0_hsl(0_0%_100%/0.06)]",
          "hover:bg-secondary/80 hover:shadow-[inset_0_1px_0_hsl(0_0%_100%/0.08),0_0_0_3px_hsl(var(--primary)/0.10)]",
        ].join(" "),
        ghost: "text-foreground/85 hover:bg-primary/10 hover:text-foreground",
        link: "rounded-md text-primary underline-offset-4 hover:underline active:scale-100",
      },
      size: {
        default: "h-10 px-4",
        sm: "h-9 rounded-lg px-3.5 text-[13px]",
        lg: "h-12 px-7 text-[15px]",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
