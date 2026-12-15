"use client";

import { useEffect, useRef } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Check, Copy, Download } from "lucide-react";
import { fieldClass } from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import { ShareAppsStrip } from "@/components/library/ShareAppsStrip";
import { DialogButton } from "@/components/misc/DialogButton";
import { Input } from "@/components/ui/input";

const QR_SIZE = 196;
const QR_LOGO_SIZE = 44;
const QR_LOGO_SRC = "/icon.png";

/** Paleta tomada directamente de `public/icon.svg`: fondo azul marino y azul cielo del avión/estela. */
const QR_NAVY = "#204870";
const QR_SKY = "#5aa0d6";

const SVG_NS = "http://www.w3.org/2000/svg";

interface ShareLinkResultProps {
  url: string;
  title?: string;
  kind?: "documento" | "carpeta";
  message?: string;
  subject?: string;
  copied?: boolean;
  onCopy: (url: string) => void;
}

const loadImage = (src: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

const svgRect = (x: number, y: number, size: number, fill: string, rx = 0) => {
  const rect = document.createElementNS(SVG_NS, "rect");
  rect.setAttribute("x", String(x));
  rect.setAttribute("y", String(y));
  rect.setAttribute("width", String(size));
  rect.setAttribute("height", String(size));
  rect.setAttribute("fill", fill);
  if (rx > 0) rect.setAttribute("rx", String(rx));
  return rect;
};

/**
 * Colorea los 3 patrones de posición de las esquinas (7×7 módulos) en el azul
 * cielo del icono, manteniendo la relación 1:1:3:1:1 y el contraste para lectura.
 */
const paintCornerFinders = (svg: SVGSVGElement) => {
  svg.querySelector("[data-qr-finders]")?.remove();

  const viewBox = svg.getAttribute("viewBox")?.trim().split(/\s+/).map(Number);
  if (!viewBox || viewBox.length !== 4 || !viewBox[2]) return;

  const modules = viewBox[2];
  const group = document.createElementNS(SVG_NS, "g");
  group.setAttribute("data-qr-finders", "true");

  const corners: [number, number][] = [
    [0, 0],
    [modules - 7, 0],
    [0, modules - 7],
  ];

  for (const [x, y] of corners) {
    group.appendChild(svgRect(x, y, 7, "#ffffff"));
    group.appendChild(svgRect(x, y, 7, QR_SKY, 1.35));
    group.appendChild(svgRect(x + 1, y + 1, 5, "#ffffff", 0.8));
    group.appendChild(svgRect(x + 2, y + 2, 3, QR_SKY, 0.55));
  }

  // Insertar antes del <image> del centro para no tapar el icono si se solapa.
  const imageNode = svg.querySelector("image");
  if (imageNode) {
    svg.insertBefore(group, imageNode);
  } else {
    svg.appendChild(group);
  }
};

/**
 * Vista unificada de enlace generado: código QR con la paleta de SIGEAC
 * (módulos en azul marino `#204870`, esquinas en azul cielo `#5aa0d6` e icono
 * centrado), descarga en PNG 2×, URL copiable y accesos directos a apps.
 */
export function ShareLinkResult({
  url,
  title,
  kind = "documento",
  message,
  subject,
  copied = false,
  onCopy,
}: ShareLinkResultProps) {
  const qrContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const svg = qrContainerRef.current?.querySelector("svg");
    if (svg) paintCornerFinders(svg);
  }, [url]);

  const downloadQRCode = async () => {
    const svg = qrContainerRef.current?.querySelector("svg");
    if (!svg) return;

    // Clonar sin el <image> externo: los navegadores omiten recursos externos
    // dentro de un SVG al pintarlo en canvas; el icono se dibuja aparte abajo.
    const cloned = svg.cloneNode(true) as SVGSVGElement;
    cloned.querySelectorAll("image").forEach((node) => node.remove());

    const svgData = new XMLSerializer().serializeToString(cloned);
    const svgBlob = new Blob([svgData], {
      type: "image/svg+xml;charset=utf-8",
    });
    const svgUrl = URL.createObjectURL(svgBlob);

    try {
      const [qrImg, logoImg] = await Promise.all([
        loadImage(svgUrl),
        loadImage(QR_LOGO_SRC).catch(() => null),
      ]);

      const scale = 2;
      const padding = 20;
      const total = (QR_SIZE + padding * 2) * scale;
      const canvas = document.createElement("canvas");
      canvas.width = total;
      canvas.height = total;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, total, total);
      ctx.drawImage(
        qrImg,
        padding * scale,
        padding * scale,
        QR_SIZE * scale,
        QR_SIZE * scale,
      );

      if (logoImg) {
        const logoPx = QR_LOGO_SIZE * scale;
        const padPx = 4 * scale;
        const boxPx = logoPx + padPx * 2;
        const boxPos = (total - boxPx) / 2;
        const logoPos = (total - logoPx) / 2;

        ctx.fillStyle = "#ffffff";
        ctx.fillRect(boxPos, boxPos, boxPx, boxPx);
        ctx.drawImage(logoImg, logoPos, logoPos, logoPx, logoPx);
      }

      const link = document.createElement("a");
      const safeName = (title?.trim() || kind).replace(
        /[^a-zA-Z0-9áéíóúÁÉÍÓÚñÑ_-]+/g,
        "_",
      );
      link.download = `QR_${safeName}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } finally {
      URL.revokeObjectURL(svgUrl);
    }
  };

  return (
    <div className="flex flex-col items-center gap-5">
      <div
        ref={qrContainerRef}
        className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
      >
        <QRCodeSVG
          value={url}
          size={QR_SIZE}
          level="H"
          fgColor={QR_NAVY}
          bgColor="#ffffff"
          imageSettings={{
            src: QR_LOGO_SRC,
            height: QR_LOGO_SIZE,
            width: QR_LOGO_SIZE,
            excavate: true,
          }}
        />
      </div>

      <div className="flex w-full items-center gap-2">
        <Input
          readOnly
          value={url}
          aria-label="Enlace"
          className={fieldClass}
          onFocus={(event) => event.currentTarget.select()}
        />
        <DialogButton
          tone="secondary"
          aria-label="Copiar enlace"
          onClick={() => onCopy(url)}
          icon={
            copied ? (
              <Check className="text-emerald-600 dark:text-emerald-400" />
            ) : (
              <Copy />
            )
          }
          className="size-10 shrink-0 px-0"
        />
      </div>

      <DialogButton
        tone="primary"
        icon={<Download />}
        onClick={downloadQRCode}
        className="w-full"
      >
        Descargar QR
      </DialogButton>

      <ShareAppsStrip
        url={url}
        title={title}
        kind={kind}
        message={message}
        subject={subject}
      />
    </div>
  );
}
