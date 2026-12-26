"use client";

import { useState } from "react";

import { initialsOf } from "@/lib/person-name";
import { cn } from "@/lib/utils";

/**
 * Avatar puramente identificativo del empleado en vistas de Cursos y Exámenes:
 * muestra su foto en miniatura de 64 px cuando existe (o sus iniciales como
 * respaldo) sin permitir ampliar, abrir, arrastrar ni descargar la imagen.
 */
export function ParticipantAvatar({
  employee,
  className,
}: {
  employee: {
    first_name?: string | null;
    last_name?: string | null;
    photo_url?: string | null;
  };
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const initials = initialsOf(employee).toUpperCase() || "?";

  return (
    <span
      aria-hidden="true"
      onContextMenu={(event) => event.preventDefault()}
      className={cn(
        "grid size-9 shrink-0 place-items-center overflow-hidden rounded-full border border-slate-200/80 bg-primary/10 text-xs font-semibold text-primary select-none dark:border-slate-700/60",
        className,
      )}
    >
      {employee.photo_url && !failed ? (
        /* eslint-disable-next-line @next/next/no-img-element -- URL firmada 64px del servidor de archivos */
        <img
          src={employee.photo_url}
          alt=""
          loading="lazy"
          draggable={false}
          onContextMenu={(event) => event.preventDefault()}
          onError={() => setFailed(true)}
          className="pointer-events-none size-full object-cover select-none"
        />
      ) : (
        initials
      )}
    </span>
  );
}
