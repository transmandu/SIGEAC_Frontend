"use client";

import { useCompanyTimezone } from "@/hooks/general/useCompanyTimezone";
import { formatInstant } from "@/lib/date";

interface Props {
  value: string | Date | null | undefined;
  /** Preset o patrón de date-fns; por defecto fecha y hora. */
  format?: Parameters<typeof formatInstant>[2];
  fallback?: string;
  /** Zona horaria explícita (p. ej. hora local del dispositivo en vistas públicas). */
  timeZone?: string;
}

/**
 * Un instante (columna datetime) en la zona de la compañía (o en una zona
 * explícita cuando se usa fuera de una sesión autenticada).
 */
export default function FormattedInstant({
  value,
  format,
  fallback,
  timeZone,
}: Props) {
  const companyTimeZone = useCompanyTimezone();

  return (
    <>{formatInstant(value, timeZone ?? companyTimeZone, format, fallback)}</>
  );
}
