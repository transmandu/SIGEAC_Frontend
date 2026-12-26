"use client";

import * as React from "react";

import { Button, type ButtonProps } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type ChildProps = {
  className?: string;
  children?: React.ReactNode;
};

/**
 * Botón disparador exclusivo del portal SMS de Hangar 74.
 * Mantiene la interacción y brillo de `ActionTriggerButton`, pero con la
 * identidad amarilla de Hangar 74 (texto, borde y resplandor al cursor).
 */
export const HangarActionTriggerButton = React.forwardRef<
  HTMLButtonElement,
  ButtonProps
>(function HangarActionTriggerButton(
  {
    className,
    children,
    disabled,
    asChild,
    onMouseEnter,
    onMouseLeave,
    onMouseMove,
    style,
    ...props
  },
  ref,
) {
  const [hovered, setHovered] = React.useState(false);
  const [pos, setPos] = React.useState({ x: 0, y: 0 });

  const track = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  const glow = (
    <span
      aria-hidden
      className="pointer-events-none absolute inset-0 transition-opacity duration-300 ease-out [--hangar-glow:92%_55%] dark:[--hangar-glow:90%_58%]"
      style={{
        opacity: hovered && !disabled ? 1 : 0,
        backgroundImage: `radial-gradient(circle 55px at ${pos.x}px ${pos.y}px, hsl(42 var(--hangar-glow) / 0.28), hsl(42 var(--hangar-glow) / 0.10) 50%, transparent 75%)`,
      }}
    />
  );

  const inner = (nodes: React.ReactNode) => (
    <>
      {glow}
      <span className="relative flex items-center justify-center gap-2 [&>svg]:mr-0 [&>svg]:shrink-0">
        {nodes}
      </span>
    </>
  );

  let content: React.ReactNode;

  if (!asChild) {
    content = inner(children);
  } else if (React.isValidElement<ChildProps>(children)) {
    content = React.cloneElement(
      children,
      {
        className: cn(
          "relative inline-flex items-center justify-center",
          children.props.className,
        ),
      },
      inner(children.props.children),
    );
  } else {
    content = children;
  }

  return (
    <Button
      ref={ref}
      variant="outline"
      disabled={disabled}
      onMouseEnter={(e) => {
        track(e);
        setHovered(true);
        onMouseEnter?.(e);
      }}
      onMouseLeave={(e) => {
        setHovered(false);
        onMouseLeave?.(e);
      }}
      onMouseMove={(e) => {
        track(e);
        onMouseMove?.(e);
      }}
      className={cn(
        "relative h-10 overflow-hidden rounded-md px-4",
        "border-border bg-background",
        "font-medium text-amber-600 dark:text-amber-400",
        "shadow-xs transition-all duration-200",
        "hover:border-amber-500/50 hover:bg-background hover:text-amber-700 hover:shadow-md",
        "dark:hover:border-amber-400/55 dark:hover:text-amber-300 dark:hover:shadow-black/30",
        "hover:-translate-y-px",
        "active:translate-y-0 active:shadow-xs max-md:active:scale-[0.97]",
        "focus-visible:ring-2 focus-visible:ring-amber-500/25",
        "disabled:opacity-50 disabled:shadow-xs disabled:hover:translate-y-0",
        className,
      )}
      style={style}
      asChild={asChild}
      {...props}
    >
      {content}
    </Button>
  );
});
