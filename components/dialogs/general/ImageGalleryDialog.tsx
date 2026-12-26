"use client";

import { useState } from "react";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Image from "next/image";

import { fullScreenOnMobile } from "@/components/dialogs/shared/FormDialogContent";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

interface ImageGalleryDialogProps {
  images: {
    src: string;
    alt: string;
  }[];
  trigger: React.ReactNode;
  initialIndex?: number;
}

export function ImageGalleryDialog({
  images,
  trigger,
  initialIndex = 0,
}: ImageGalleryDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(initialIndex);

  const goToNextImage = () => {
    setCurrentIndex((prevIndex) => (prevIndex + 1) % images.length);
  };

  const goToPreviousImage = () => {
    setCurrentIndex(
      (prevIndex) => (prevIndex - 1 + images.length) % images.length,
    );
  };

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open) {
      setTimeout(() => setCurrentIndex(initialIndex), 300);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowLeft") goToPreviousImage();
    if (event.key === "ArrowRight") goToNextImage();
    if (event.key === "Escape") setIsOpen(false);
  };

  if (images.length === 0) return null;

  // Los blob: (FileServer) y data: no son rutas servibles por /_next/image, así
  // que se cargan tal cual en vez de pasar por el optimizador.
  const currentImage = images[currentIndex];
  const isInlineSource =
    currentImage.src.startsWith("blob:") ||
    currentImage.src.startsWith("data:");

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent
        aria-describedby={undefined}
        className={cn(
          "max-w-none overflow-hidden border-0 bg-black/95 p-0 text-white sm:h-[88dvh] sm:w-[92vw] sm:max-w-5xl sm:rounded-xl [&>button]:z-50 [&>button]:text-white [&>button]:opacity-90 [&>button]:hover:bg-white/15 [&>button]:hover:opacity-100",
          fullScreenOnMobile,
        )}
        onKeyDown={handleKeyDown}
      >
        <VisuallyHidden>
          <DialogTitle>{currentImage.alt || "Galería de imágenes"}</DialogTitle>
        </VisuallyHidden>

        {/* Left arrow */}
        {images.length > 1 && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Imagen anterior"
            className="absolute top-1/2 left-2 z-50 size-10 -translate-y-1/2 rounded-lg bg-black/40 text-white hover:bg-white/20 sm:left-4 sm:size-11"
            onClick={goToPreviousImage}
          >
            <ChevronLeft className="size-5 sm:size-6" />
          </Button>
        )}

        {/* Right arrow */}
        {images.length > 1 && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Imagen siguiente"
            className="absolute top-1/2 right-2 z-50 size-10 -translate-y-1/2 rounded-lg bg-black/40 text-white hover:bg-white/20 sm:right-4 sm:size-11"
            onClick={goToNextImage}
          >
            <ChevronRight className="size-5 sm:size-6" />
          </Button>
        )}

        {/* Image counter */}
        {images.length > 1 && (
          <div className="absolute top-3 left-3 z-50 rounded-md bg-black/60 px-2.5 py-1 text-xs font-medium tabular-nums text-white sm:top-4 sm:left-4 sm:text-sm">
            {currentIndex + 1} / {images.length}
          </div>
        )}

        {/* Current image - Contenedor principal */}
        <div className="flex h-full w-full items-center justify-center p-4 pt-12 pb-12 sm:p-8">
          <div className="relative flex h-full w-full items-center justify-center">
            <Image
              src={currentImage.src}
              alt={currentImage.alt}
              width={1200}
              height={900}
              className="max-h-full max-w-full object-contain"
              unoptimized={isInlineSource}
            />
          </div>
        </div>

        {/* Thumbnails (optional) */}
        {images.length > 1 && (
          <div className="absolute bottom-2 sm:bottom-3 left-1/2 transform -translate-x-1/2 z-50 flex gap-1 sm:gap-2">
            {images.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentIndex(index)}
                className={cn(
                  "w-2 h-2 sm:w-3 sm:h-3 rounded-full transition-all",
                  index === currentIndex
                    ? "bg-white"
                    : "bg-white/50 hover:bg-white/70",
                )}
              />
            ))}
          </div>
        )}

        {/* Touch swipe area for mobile */}
        <div className="absolute inset-0 z-40 flex">
          <div className="flex-1 cursor-pointer" onClick={goToPreviousImage} />
          <div className="flex-1 cursor-pointer" onClick={goToNextImage} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
