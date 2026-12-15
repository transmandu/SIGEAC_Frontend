"use client";

import { useSyncExternalStore } from "react";
import { Mail, MessageCircle, Send, Share2, Users } from "lucide-react";

const noopSubscribe = () => () => {};
const getClientNativeShare = () =>
  typeof navigator !== "undefined" && typeof navigator.share === "function";
const getServerNativeShare = () => false;

interface ShareAppsStripProps {
  url: string;
  title?: string;
  kind?: "documento" | "carpeta";
  /** Texto personalizado antes de la URL (si se omite, usa el formato de biblioteca). */
  message?: string;
  /** Asunto personalizado para correo electrónico. */
  subject?: string;
}

/**
 * Accesos directos para enviar un enlace compartido desde WhatsApp, Telegram,
 * Microsoft Teams, correo o el menú nativo del sistema (Messenger, AirDrop, etc.)
 * con el mensaje listo para enviar.
 */
export function ShareAppsStrip({
  url,
  title,
  kind = "documento",
  message,
  subject,
}: ShareAppsStripProps) {
  const canNativeShare = useSyncExternalStore(
    noopSubscribe,
    getClientNativeShare,
    getServerNativeShare,
  );

  const label = title?.trim() ? `«${title.trim()}»` : `este ${kind}`;
  const text =
    message?.trim() ||
    `Hola, te comparto el enlace de ${kind === "carpeta" ? "la carpeta" : "el documento"} ${label}:`;
  const fullMessage = `${text}\n${url}`;
  const emailSubject =
    subject?.trim() ||
    (title?.trim()
      ? `SIGEAC · ${title.trim()}`
      : `SIGEAC · Enlace compartido`);

  const handleNativeShare = async () => {
    try {
      await navigator.share({
        title: title?.trim() || "Enlace compartido",
        text,
        url,
      });
    } catch {
      // El usuario cerró el menú nativo sin enviar.
    }
  };

  const apps = [
    {
      name: "WhatsApp",
      href: `https://wa.me/?text=${encodeURIComponent(fullMessage)}`,
      icon: MessageCircle,
      iconClass: "text-emerald-600 dark:text-emerald-400",
      bgClass: "bg-emerald-500/10 group-hover:bg-emerald-500/15",
    },
    {
      name: "Telegram",
      href: `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`,
      icon: Send,
      iconClass: "text-sky-600 dark:text-sky-400",
      bgClass: "bg-sky-500/10 group-hover:bg-sky-500/15",
    },
    {
      name: "Teams",
      href: `https://teams.microsoft.com/share?href=${encodeURIComponent(url)}&msgText=${encodeURIComponent(text)}`,
      icon: Users,
      iconClass: "text-indigo-600 dark:text-indigo-400",
      bgClass: "bg-indigo-500/10 group-hover:bg-indigo-500/15",
    },
    {
      name: "Correo",
      href: `mailto:?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(fullMessage)}`,
      icon: Mail,
      iconClass: "text-amber-600 dark:text-amber-400",
      bgClass: "bg-amber-500/10 group-hover:bg-amber-500/15",
      external: false,
    },
  ];

  const tileClass =
    "group flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl border border-slate-200/80 bg-background px-1.5 py-2 text-[11px] font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-muted/50 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary/30 dark:border-slate-700/70 dark:text-slate-200 dark:hover:border-slate-600";

  return (
    <div className="w-full space-y-2.5 border-t border-border/60 pt-4">
      <p className="text-center text-xs font-medium text-slate-600 dark:text-slate-400">
        Enviar por
      </p>
      <div
        className={`grid w-full gap-1.5 ${
          canNativeShare ? "grid-cols-5" : "grid-cols-4"
        }`}
      >
        {apps.map((app) => {
          const Icon = app.icon;
          const isExternal = app.external !== false;
          return (
            <a
              key={app.name}
              href={app.href}
              target={isExternal ? "_blank" : undefined}
              rel={isExternal ? "noopener noreferrer" : undefined}
              className={tileClass}
            >
              <span
                className={`grid size-7 place-items-center rounded-lg transition-colors sm:size-8 ${app.bgClass}`}
              >
                <Icon className={`size-3.5 sm:size-4 ${app.iconClass}`} />
              </span>
              <span className="max-w-full truncate">{app.name}</span>
            </a>
          );
        })}

        {canNativeShare && (
          <button
            type="button"
            onClick={handleNativeShare}
            className={tileClass}
          >
            <span className="grid size-7 place-items-center rounded-lg bg-primary/10 transition-colors group-hover:bg-primary/15 sm:size-8">
              <Share2 className="size-3.5 text-primary sm:size-4" />
            </span>
            <span className="max-w-full truncate">Más apps</span>
          </button>
        )}
      </div>
    </div>
  );
}
