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
import Image from "next/image";

interface FeatureCard {
  image: string;
  title: string;
  items: string[];
}

interface FeaturesDialogProps {
  features: FeatureCard[];
  children: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export default function FeaturesDialog({
  features,
  children,
  open,
  onOpenChange,
}: FeaturesDialogProps) {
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
    "border-l-4 border-l-green-200 dark:bg-green-950/10 dark:border-l-green-800",
    "border-l-4 border-l-purple-200 dark:bg-purple-950/10 dark:border-l-purple-800",
    "border-l-4 border-l-amber-200 dark:bg-amber-950/10 dark:border-l-amber-800",
  ];

  return (
    <>
      {/* El div que activa el dialog al hacer click */}
      <div
        onClick={() => handleOpenChange(true)}
        className="h-full cursor-pointer"
      >
        {children}
      </div>

      <Dialog open={isOpen} onOpenChange={handleOpenChange}>
        <DialogContent
          className={cn(
            "overflow-y-auto max-sm:p-4 sm:max-h-[85dvh] sm:w-[calc(100%-2rem)] sm:max-w-6xl",
            fullScreenOnMobile,
          )}
        >
          <DialogHeader>
            <DialogTitle className="pr-8 text-center text-xl font-semibold sm:text-2xl">
              Responsabilidades SMS
            </DialogTitle>
            <DialogDescription className="text-center text-sm sm:text-base">
              Conozca las responsabilidades del personal en materia de Sistema
              de Gestión de Seguridad
            </DialogDescription>
          </DialogHeader>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:mt-6 md:grid-cols-2">
            {features.map((feature, index) => (
              <Card
                key={index}
                className={cn(
                  "hover:shadow-lg transition-all duration-300 hover:scale-[1.02] h-full",
                  cardColors[index % cardColors.length],
                )}
              >
                <CardHeader className="pb-3">
                  <div className="flex justify-center mb-2">
                    <Image
                      src={feature.image}
                      alt={feature.title}
                      width={600}
                      height={400}
                      className="w-16 h-16 object-cover rounded-lg"
                    />
                  </div>
                  <CardTitle className="text-center text-lg font-semibold text-gray-800 dark:text-gray-200">
                    {feature.title}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {feature.items.map((item, itemIndex) => (
                      <li
                        key={itemIndex}
                        className="flex items-start text-sm text-gray-700 dark:text-gray-300 leading-relaxed"
                      >
                        <span className="text-blue-500 mr-2 mt-1 shrink-0">
                          •
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
