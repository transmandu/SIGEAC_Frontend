import { useEffect, useState } from "react";

/**
 * `false` al montar y `true` pasado `ms`. Sirve para que el trabajo que no es
 * de la pantalla (las alertas del encabezado) espere a que la propia pantalla
 * pida y pinte lo suyo, en vez de competir con ella por las mismas conexiones
 * y por los mismos procesos del servidor al cargar.
 */
export function useAfterDelay(ms: number): boolean {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setReady(true), ms);
    return () => clearTimeout(timer);
  }, [ms]);

  return ready;
}
