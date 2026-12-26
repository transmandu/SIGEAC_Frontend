"use client";

import { useEffect, useRef, useState } from "react";
import { useTheme } from "next-themes";

import { cn } from "@/lib/utils";

type TurnstileRenderOptions = {
  sitekey: string;
  action?: string;
  theme?: "light" | "dark" | "auto";
  size?: "normal" | "compact" | "flexible";
  language?: string;
  callback?: (token: string) => void;
  "expired-callback"?: () => void;
  "error-callback"?: () => void;
  "timeout-callback"?: () => void;
};

type TurnstileApi = {
  render: (container: HTMLElement, options: TurnstileRenderOptions) => string;
  reset: (widgetId?: string) => void;
  remove: (widgetId?: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const TURNSTILE_SCRIPT_ID = "cloudflare-turnstile-script";
const TURNSTILE_SCRIPT_SRC =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

let turnstileLoadPromise: Promise<void> | null = null;

function loadTurnstileScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.turnstile) return Promise.resolve();
  if (turnstileLoadPromise) return turnstileLoadPromise;

  turnstileLoadPromise = new Promise<void>((resolve, reject) => {
    const existing = document.getElementById(
      TURNSTILE_SCRIPT_ID,
    ) as HTMLScriptElement | null;

    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener(
        "error",
        () => reject(new Error("No se pudo cargar Cloudflare Turnstile.")),
        { once: true },
      );
      return;
    }

    const script = document.createElement("script");
    script.id = TURNSTILE_SCRIPT_ID;
    script.src = TURNSTILE_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      turnstileLoadPromise = null;
      reject(new Error("No se pudo cargar Cloudflare Turnstile."));
    };
    document.head.appendChild(script);
  });

  return turnstileLoadPromise;
}

type TurnstileWidgetProps = {
  onVerify: (token: string) => void;
  onExpire?: () => void;
  onError?: () => void;
  action?: string;
  theme?: "light" | "dark" | "auto";
  className?: string;
};

/**
 * Widget reutilizable de Cloudflare Turnstile. Carga el script oficial una
 * sola vez y avisa al formulario cuando hay token, expira o falla. Para pedir
 * un token nuevo se remonta con una `key` distinta (ver `useTurnstileCaptcha`).
 */
export function TurnstileWidget({
  onVerify,
  onExpire,
  onError,
  action = "sms_public_form",
  theme = "auto",
  className,
}: TurnstileWidgetProps) {
  const { resolvedTheme } = useTheme();
  const containerRef = useRef<HTMLDivElement>(null);
  const callbacksRef = useRef({ onVerify, onExpire, onError });
  const hasRenderedRef = useRef(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const effectiveTheme: "light" | "dark" | null =
    theme === "auto"
      ? resolvedTheme === "dark"
        ? "dark"
        : resolvedTheme === "light"
          ? "light"
          : null
      : theme;

  useEffect(() => {
    callbacksRef.current = { onVerify, onExpire, onError };
  }, [onVerify, onExpire, onError]);

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY || !effectiveTheme) return;

    if (hasRenderedRef.current) {
      callbacksRef.current.onVerify("");
    }

    let cancelled = false;
    let widgetId: string | null = null;

    loadTurnstileScript()
      .then(() => {
        if (cancelled || !containerRef.current || !window.turnstile) return;

        hasRenderedRef.current = true;
        widgetId = window.turnstile.render(containerRef.current, {
          sitekey: TURNSTILE_SITE_KEY,
          action,
          theme: effectiveTheme,
          size: "flexible",
          language: "es",
          callback: (token) => callbacksRef.current.onVerify(token),
          "expired-callback": () => callbacksRef.current.onExpire?.(),
          "error-callback": () => callbacksRef.current.onError?.(),
          "timeout-callback": () => callbacksRef.current.onExpire?.(),
        });
      })
      .catch(() => {
        if (cancelled) return;
        setLoadError(
          "No se pudo cargar la verificación de seguridad. Revise su conexión e intente nuevamente.",
        );
      });

    return () => {
      cancelled = true;
      if (widgetId && window.turnstile) {
        window.turnstile.remove(widgetId);
      }
    };
  }, [action, effectiveTheme]);

  if (!TURNSTILE_SITE_KEY) {
    return (
      <p role="alert" className="text-sm text-destructive">
        La verificación de seguridad no está configurada.
      </p>
    );
  }

  if (loadError) {
    return (
      <p role="alert" className="text-sm text-destructive">
        {loadError}
      </p>
    );
  }

  return (
    <div className="flex w-full max-w-full justify-center overflow-x-auto">
      <div
        ref={containerRef}
        className={cn("w-full max-w-sm", className)}
      />
    </div>
  );
}
