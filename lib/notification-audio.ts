/**
 * Reproductor del sonido de notificaciones.
 *
 * Intenta reproducir directamente sin bloquear por clic previo: tras iniciar
 * sesión o cualquier interacción en la app el navegador ya concede el gesto.
 * Si el navegador bloquea el autoplay (p. ej. tras recargar con F5 sin haber
 * interactuado aún), el rechazo se ignora en silencio.
 */

export type NotificationPlayer = {
  /** Reproduce el sonido de notificación si el navegador lo permite. */
  play: () => void;
  dispose: () => void;
};

export function createNotificationPlayer(src: string): NotificationPlayer {
  if (typeof window === "undefined") {
    return { play: () => {}, dispose: () => {} };
  }

  const audio = new Audio(src);
  audio.preload = "auto";

  let disposed = false;

  const play = () => {
    if (disposed) return;

    // Reiniciar el elemento cortaría el sonido anterior a media reproducción;
    // un clon deja que los avisos encimados suenen completos.
    const voice = audio.cloneNode() as HTMLAudioElement;
    voice.volume = 1;

    voice.play().catch(() => {
      // El navegador bloqueó el autoplay (p. ej. recarga sin interacción previa).
    });
  };

  return {
    play,
    dispose: () => {
      disposed = true;
      audio.pause();
    },
  };
}
