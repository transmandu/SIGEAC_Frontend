import type { QueryClient, QueryKey } from "@tanstack/react-query";

/**
 * Sincronización de la caché de React Query entre pestañas del mismo navegador.
 *
 * Cada pestaña tiene su propia caché en memoria, así que una mutación en la
 * pestaña A dejaba a la B mostrando datos viejos hasta que se refrescara.
 *
 * Interceptamos `queryClient.invalidateQueries` directamente (en vez de
 * depender solo de `QueryCache.subscribe`): el cache solo emite `invalidate`
 * para queries que YA existen en la pestaña emisora, pero es muy frecuente que
 * la pestaña A invalide una key que nunca cargó y que sí está abierta en la
 * pestaña B (p. ej. editar datos en `/cuenta` mientras otra pestaña muestra
 * `Recursos Humanos → Empleados`).
 */

const CHANNEL_NAME = "sigeac-query-sync";

type SyncMessage = {
  /** Identifica a la pestaña emisora para que ignore su propio mensaje. */
  origin: string;
  queryKey: QueryKey;
  /** Refleja el `exact` del invalidateQueries original. */
  exact: boolean;
};

const TAB_ID =
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random()}`;

let channel: BroadcastChannel | null = null;

const getChannel = (): BroadcastChannel | null => {
  if (typeof window === "undefined" || !("BroadcastChannel" in window)) {
    return null;
  }

  if (!channel) {
    try {
      channel = new BroadcastChannel(CHANNEL_NAME);
    } catch {
      // Algunos navegadores lo bloquean con cookies de terceros deshabilitadas.
      return null;
    }
  }

  return channel;
};

/**
 * Solo se replican keys serializables: una key con funciones, clases o
 * referencias del DOM reventaría el structured clone del BroadcastChannel y
 * tumbaría la invalidación local que ya ocurrió.
 */
const isCloneable = (queryKey: QueryKey): boolean => {
  try {
    JSON.stringify(queryKey);
    return true;
  } catch {
    return false;
  }
};

const publish = (queryKey: QueryKey, exact: boolean) => {
  const bc = getChannel();

  if (!bc || !isCloneable(queryKey)) return;

  const message: SyncMessage = { origin: TAB_ID, queryKey, exact };

  try {
    bc.postMessage(message);
  } catch {
    // Un fallo al publicar no debe romper la pestaña que hizo la mutación:
    // la otra simplemente se entera al refrescar, como antes.
  }
};

/**
 * Conecta el QueryClient al canal. Devuelve la función de limpieza.
 */
export const setupCrossTabSync = (queryClient: QueryClient): (() => void) => {
  const bc = getChannel();

  if (!bc) return () => {};

  // Marca las invalidaciones que llegan de otra pestaña, para no reenviarlas y
  // provocar un ida y vuelta entre las dos.
  let applyingRemote = false;

  const originalInvalidate = queryClient.invalidateQueries.bind(queryClient);

  queryClient.invalidateQueries = ((filters, options) => {
    if (
      !applyingRemote &&
      filters &&
      typeof filters === "object" &&
      "queryKey" in filters &&
      Array.isArray(filters.queryKey)
    ) {
      publish(filters.queryKey, Boolean(filters.exact));
    }

    return originalInvalidate(filters, options);
  }) as typeof queryClient.invalidateQueries;

  const onMessage = (event: MessageEvent<SyncMessage>) => {
    const message = event.data;

    if (!message || typeof message !== "object") return;
    if (message.origin === TAB_ID) return;
    if (!Array.isArray(message.queryKey)) return;

    applyingRemote = true;

    try {
      originalInvalidate({
        queryKey: message.queryKey,
        exact: message.exact,
        // Marca como obsoletas las inactivas en caché y refetchea al instante
        // las que estén montadas en pantalla.
        refetchType: "active",
      });
    } finally {
      applyingRemote = false;
    }
  };

  bc.addEventListener("message", onMessage);

  return () => {
    queryClient.invalidateQueries = originalInvalidate;
    bc.removeEventListener("message", onMessage);
  };
};

/**
 * Propaga a las demás pestañas un cambio que NO pasó por `invalidateQueries`,
 * típicamente un update optimista vía `setQueryData`. La otra pestaña no puede
 * reaplicar el update (no conoce la función updater), así que refetchea la key.
 */
export const broadcastQueryInvalidation = (
  queryKey: QueryKey,
  exact = false,
) => {
  publish(queryKey, exact);
};
