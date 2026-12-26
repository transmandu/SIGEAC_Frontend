"use client";

import Image from "next/image";
import { FileText } from "lucide-react";
import LinkifiedText from "@/components/misc/LinkifiedText";
import { toImageSrc } from "./requisition-detail.meta";

export const ContextSection = ({
  title,
  icon: Icon,
  content,
  emptyMessage,
  action,
}: {
  title: string;
  icon: typeof FileText;
  content?: string | null;
  emptyMessage: string;
  action?: React.ReactNode;
}) => (
  <div className="relative flex h-full min-w-0 flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 dark:border-slate-700/60 dark:bg-slate-900/60">
    <div className="mb-3 flex shrink-0 items-center gap-3 select-none">
      <span className="whitespace-nowrap text-xs font-semibold text-muted-foreground">
        {title}
      </span>
      <div className="h-px flex-1 bg-border/50" />
      {action}
    </div>

    <div className="flex h-25 items-center justify-center overflow-y-auto sm:h-30">
      {content?.trim() ? (
        <p className="w-full min-w-0 indent-5 whitespace-pre-wrap text-sm leading-relaxed text-foreground/80 wrap-anywhere">
          <LinkifiedText text={content} />
        </p>
      ) : (
        <div className="flex flex-col items-center gap-1.5 text-muted-foreground select-none">
          <Icon className="size-4 opacity-60" />
          <span className="text-xs">{emptyMessage}</span>
        </div>
      )}
    </div>
  </div>
);

export const ImageAttachment = ({
  image,
  onImageClick,
}: {
  image: string;
  onImageClick: (image: string) => void;
}) => {
  const src = toImageSrc(image);
  if (!src) return null;

  return (
    <div className="relative flex w-full items-center justify-center">
      <div className="mr-4 hidden h-px flex-1 bg-border/50 md:flex" />

      <div className="relative w-fit max-w-75 shrink-0 space-y-2 rounded-xl border border-slate-200 bg-white p-2.5 shadow-xs dark:border-slate-700/60 dark:bg-slate-900/60">
        <div className="flex items-center gap-2 select-none">
          <span className="whitespace-nowrap text-xs font-semibold text-muted-foreground">
            Imagen adjunta
          </span>
          <div className="hidden h-px flex-1 bg-border/50 md:block" />
        </div>

        <button
          type="button"
          onClick={() => onImageClick(image)}
          aria-label="Ampliar imagen adjunta"
          className="flex items-center justify-center"
        >
          <div className="max-h-40 max-w-65">
            <Image
              src={src}
              alt="Imagen adjunta de la solicitud"
              width={260}
              height={160}
              className="h-auto max-h-40 w-auto max-w-full cursor-pointer object-contain transition hover:opacity-90"
            />
          </div>
        </button>
      </div>

      <div className="ml-4 hidden h-px flex-1 bg-border/50 md:flex" />
    </div>
  );
};
