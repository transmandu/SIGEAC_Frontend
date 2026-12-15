"use client";

import { useAuth } from "@/contexts/AuthContext";
import { useCallback, useState } from "react";

/**
 * Estado compartido para integrar Turnstile en cualquier formulario.
 *
 * `enabled` solo es verdadero cuando el formulario pidió captcha y la sesión
 * actual es anónima: el backend deja pasar a usuarios autenticados por
 * Sanctum, así que la UI hace lo mismo. `resetKey` se pasa como `key` al
 * `TurnstileWidget` para obtener un token nuevo tras expirar o fallar.
 */
export function useTurnstileCaptcha(requireCaptcha = false) {
  const { isAuthenticated } = useAuth();
  const enabled = requireCaptcha && !isAuthenticated;
  const [token, setToken] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [resetKey, setResetKey] = useState(0);

  const onVerify = useCallback((value: string) => {
    setToken(value);
    setError(null);
  }, []);

  const onExpire = useCallback(() => {
    setToken("");
    setError(
      "La verificación de seguridad expiró. Vuelve a completarla para continuar.",
    );
    setResetKey((current) => current + 1);
  }, []);

  const onError = useCallback(() => {
    setToken("");
    setError(
      "No se pudo cargar la verificación de seguridad. Revisa tu conexión e intenta nuevamente.",
    );
  }, []);

  const reset = useCallback(() => {
    setToken("");
    setError(null);
    setResetKey((current) => current + 1);
  }, []);

  const requireToken = useCallback((): string | null => {
    if (!enabled) return null;
    if (!token) {
      setError("Completa la verificación de seguridad.");
      return null;
    }
    return token;
  }, [enabled, token]);

  return {
    enabled,
    token,
    error,
    resetKey,
    onVerify,
    onExpire,
    onError,
    reset,
    requireToken,
  };
}
