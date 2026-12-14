import type { CriticalAlert } from "./types";

/**
 * Orden entre dos vencimientos de planificación del mismo peso: primero el que
 * antes vence según su fecha estimada y, a igual fecha, el que menos porcentaje
 * le queda. Lo que no tiene estimación (sin vuelos recientes con qué proyectar)
 * va después de lo que sí la tiene, ordenado también por su porcentaje.
 *
 * Es el mismo criterio que el backend aplica al informe de remanente por correo
 * (AlertPriority); si cambia uno, cambia el otro. Devuelve 0 cuando alguna de
 * las dos no es un vencimiento, para que el orden de llegada siga mandando.
 */
export function compareControlAlerts(
  a: CriticalAlert,
  b: CriticalAlert,
): number {
  const first = a.maintenanceMeta;
  const second = b.maintenanceMeta;
  if (!first || !second) return 0;

  if (first.estimateIso !== second.estimateIso) {
    if (first.estimateIso === null) return 1;
    if (second.estimateIso === null) return -1;
    return first.estimateIso < second.estimateIso ? -1 : 1;
  }

  return first.remainingPercent - second.remainingPercent;
}
