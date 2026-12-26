"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { fullScreenOnMobile } from "@/components/dialogs/shared/FormDialogContent";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface Concept {
  title: string;
  concept: string;
}

interface SMSConceptsDialogProps {
  concepts: Concept[];
  title: string;
  description: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function SMSConceptsDialog({
  concepts,
  title,
  description,
  open,
  onOpenChange,
}: SMSConceptsDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false);

  const isOpen = open !== undefined ? open : internalOpen;

  const handleOpenChange = (newOpen: boolean) => {
    if (onOpenChange) {
      onOpenChange(newOpen);
    } else {
      setInternalOpen(newOpen);
    }
  };

  const cardColors = [
    "border-l-4 border-l-blue-200 dark:bg-blue-950/10 dark:border-l-blue-800",
    "border-l-4 border-l-green-200  dark:bg-green-950/10 dark:border-l-green-800",
    "border-l-4 border-l-purple-200  dark:bg-purple-950/10 dark:border-l-purple-800",
    "border-l-4 border-l-amber-200  dark:bg-amber-950/10 dark:border-l-amber-800",
  ];

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent
        className={cn(
          "overflow-y-auto max-sm:p-4 sm:max-h-[85dvh] sm:w-[calc(100%-2rem)] sm:max-w-4xl",
          fullScreenOnMobile,
        )}
      >
        <DialogHeader>
          <DialogTitle className="pr-8 text-center text-xl font-semibold sm:text-2xl">
            {title}
          </DialogTitle>
          <DialogDescription className="text-center text-sm sm:text-base">
            {description}
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:mt-6 md:grid-cols-2">
          {concepts.map((concept, index) => (
            <Card
              key={index}
              className={cn(
                "rounded-xl transition-all duration-300 hover:shadow-md",
                cardColors[index % cardColors.length],
              )}
            >
              <CardHeader className="pb-2.5 sm:pb-3">
                <CardTitle className="text-center text-base font-semibold text-foreground sm:text-lg">
                  {concept.title}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-left text-sm leading-relaxed text-muted-foreground sm:text-justify">
                  {concept.concept}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
