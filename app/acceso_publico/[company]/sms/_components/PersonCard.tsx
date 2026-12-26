"use client";

import React from 'react';
import Image from 'next/image';
import { fullScreenOnMobile } from "@/components/dialogs/shared/FormDialogContent";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogTrigger,
  DialogTitle,
} from "@/components/ui/dialog";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";

interface PersonProps {
  role: string;
  image: string;
  description: string;
}

export const PersonCard = ({ role, image, description }: PersonProps) => {
  return (
    <Card className="relative overflow-hidden rounded-xl border border-border/60 bg-background/60 shadow-xs">
      <div className="grid min-h-64 grid-cols-1 gap-0 md:min-h-87.5 md:grid-cols-[2fr_1fr]">
        {/* IMAGE SECTION */}
        <div className="flex items-center justify-center">
          <Dialog>
            <DialogTrigger asChild>
              <button
                type="button"
                aria-label={`Ampliar imagen de ${role}`}
                className="relative h-60 w-full cursor-zoom-in overflow-hidden sm:h-76 md:h-92"
              >
                <Image
                  src={image}
                  alt={role}
                  fill
                  /* object-contain garantiza ver la foto completa sin recortes */
                  className="object-contain"
                />
              </button>
            </DialogTrigger>

            <DialogContent
              aria-describedby={undefined}
              className={`max-w-5xl border-none bg-transparent p-0 shadow-none [&>button]:text-white [&>button]:opacity-90 [&>button]:hover:bg-white/15 [&>button]:hover:opacity-100 ${fullScreenOnMobile}`}
            >
              <VisuallyHidden>
                <DialogTitle>{role}</DialogTitle>
              </VisuallyHidden>
              <div className="relative h-[80dvh] w-full sm:h-[90dvh]">
                <Image
                  src={image}
                  alt={role}
                  fill
                  className="object-contain"
                />
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* INFO SECTION */}
        <div className="flex flex-col justify-center p-4 sm:p-5">
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-foreground leading-tight">
              {role}
            </h3>
            <p className="text-sm text-muted-foreground leading-tight">
              {description}
            </p>
          </div>
        </div>
      </div>
    </Card>
  );
};
