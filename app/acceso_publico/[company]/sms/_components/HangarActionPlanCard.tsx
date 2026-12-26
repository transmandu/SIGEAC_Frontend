"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { Card, CardContent, CardDescription } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { HangarActionTriggerButton } from "./HangarActionTriggerButton";

interface HangarActionPlanCardProps {
  imageUrl?: string;
  imageAlt?: string;
  title?: string;
  description: string;
  actionLink?: {
    href: string;
    label: string;
    target?: "_blank" | "_self" | "_parent" | "_top";
  };
  className?: string;
}

/**
 * Tarjeta de plan de emergencia exclusiva del portal SMS de Hangar 74.
 * Mantiene la misma estructura responsive que `CustomCard`, aplicando la
 * paleta amarilla corporativa sin alterar el componente global.
 */
export function HangarActionPlanCard({
  imageUrl,
  imageAlt = "Imagen de referencia",
  title,
  description,
  actionLink,
  className,
}: HangarActionPlanCardProps) {
  const isDialogTriggerAction =
    !actionLink?.href || actionLink.href === "#";

  return (
    <Card
      className={cn(
        "flex w-full flex-col rounded-xl border border-slate-200 bg-white shadow-xs transition-colors hover:border-amber-500/45 dark:border-slate-700/60 dark:bg-slate-900/60 dark:hover:border-amber-400/45",
        className,
      )}
    >
      <CardDescription className="hidden" />
      <CardContent className="flex grow flex-col items-center p-4 sm:items-stretch sm:p-6">
        <div className="flex w-full flex-col items-center justify-center gap-3 min-[380px]:flex-row min-[380px]:gap-4 sm:flex-1 sm:flex-col sm:gap-0">
          {imageUrl && (
            <div className="relative flex size-20 shrink-0 justify-center min-[380px]:size-24 sm:mb-4 sm:size-44 lg:size-52">
              <Image
                src={`${process.env.NEXT_PUBLIC_STORAGE_BASE_URL}${imageUrl}`}
                alt={imageAlt}
                fill
                className="object-contain"
              />
            </div>
          )}

          <div className="flex min-w-0 w-full flex-1 flex-col justify-center">
            {title && (
              <h3 className="mb-1.5 text-center text-sm font-semibold text-foreground min-[380px]:text-left sm:mb-2 sm:text-center sm:text-base">
                {title}
              </h3>
            )}
            <p className="flex-1 text-center text-xs leading-relaxed text-muted-foreground min-[380px]:text-left sm:text-center sm:text-sm">
              {description}
            </p>
          </div>
        </div>

        {actionLink && (
          <div className="mt-4 flex w-full justify-center">
            {isDialogTriggerAction ? (
              <HangarActionTriggerButton
                type="button"
                size="sm"
                className="w-full max-sm:h-10 sm:w-auto sm:min-w-36"
              >
                <span>{actionLink.label}</span>
                <ArrowRight className="size-4" />
              </HangarActionTriggerButton>
            ) : (
              <HangarActionTriggerButton
                asChild
                size="sm"
                className="w-full max-sm:h-10 sm:w-auto sm:min-w-36"
              >
                <Link
                  href={actionLink.href}
                  target={actionLink.target || "_self"}
                >
                  <span>{actionLink.label}</span>
                  <ArrowRight className="size-4" />
                </Link>
              </HangarActionTriggerButton>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
