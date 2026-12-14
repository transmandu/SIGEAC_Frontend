"use client";

/**
 * Última línea de la leyenda de colores de un control: el punto hueco. Explica
 * que un aro (en vez de un punto lleno) es un ítem en alerta por remanente cuyo
 * vencimiento estimado aún queda fuera de la anticipación de las alertas.
 */
export function FarLegendItem() {
  return (
    <div className="flex items-start gap-2 border-t pt-3">
      <span
        aria-hidden
        className="mt-1 size-2 shrink-0 rounded-full border-[1.5px] border-muted-foreground bg-transparent"
      />
      <div>
        <p className="text-sm font-medium leading-none">Punto hueco</p>
        <p className="mt-1 text-xs text-muted-foreground">
          Está en alerta por su remanente, pero según el uso reciente de la
          aeronave su vencimiento aún queda lejos y no genera alertas todavía.
          El punto lleno es lo que sí requiere atención.
        </p>
      </div>
    </div>
  );
}
