"use client";

import { ReactQRCode } from "@lglab/react-qr-code";
import { forwardRef, useCallback, useImperativeHandle, useRef } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface QRGeneratorPrintOptions {
  title?: string;
  subtitle?: string;
}

export interface QRGeneratorHandle {
  downloadPng: () => Promise<void>;
  printQr: (options?: QRGeneratorPrintOptions) => Promise<void>;
}

interface QRGeneratorProps {
  value: string;
  fileName?: string;
  size?: number;
  bgColor?: string;
  fgColor?: string;
  showDownloadButton?: boolean;
  showLink?: boolean;
  innerColor?: string;
  outerColor?: string;
  moduleColor?: string;
  imageSrc?: string;
  buttonDataTour?: string;
  linkDataTour?: string;
}

function encodeUtf8ToBase64(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

async function renderContainerSvgToPng(
  container: HTMLDivElement | null,
): Promise<string | null> {
  if (!container) return null;

  const svg = container.querySelector("svg");
  if (!svg) return null;

  const svgClone = svg.cloneNode(true) as SVGElement;

  const imageEl = svgClone.querySelector("image");
  if (imageEl) {
    const href =
      imageEl.getAttribute("href") ?? imageEl.getAttribute("xlink:href");
    if (href && !href.startsWith("data:")) {
      try {
        const response = await fetch(href);
        const blob = await response.blob();
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result ?? ""));
          reader.onerror = () => reject(new Error("FileReader error"));
          reader.readAsDataURL(blob);
        });
        imageEl.setAttribute("href", dataUrl);
      } catch {
        console.error("Failed to embed image in QR download");
      }
    }
  }

  const svgData = new XMLSerializer().serializeToString(svgClone);
  const svgBase64 = encodeUtf8ToBase64(svgData);

  return new Promise<string | null>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      canvas.width = img.width || 300;
      canvas.height = img.height || 300;
      ctx?.drawImage(img, 0, 0);
      resolve(canvas.toDataURL("image/png"));
    };
    img.onerror = () => resolve(null);
    img.src = `data:image/svg+xml;base64,${svgBase64}`;
  });
}

const QRGenerator = forwardRef<QRGeneratorHandle, QRGeneratorProps>(
  function QRGenerator(
    {
      value,
      fileName = "qr-code",
      size = 256,
      innerColor = "#000000",
      outerColor = "#FFF",
      moduleColor = "#000000",
      bgColor = "#FFFFFF",
      showDownloadButton = true,
      showLink = false,
      imageSrc = "/aircraft.png",
      buttonDataTour,
      linkDataTour,
    },
    ref,
  ) {
    const qrRef = useRef<HTMLDivElement>(null);

    const downloadPng = useCallback(async () => {
      const pngFile = await renderContainerSvgToPng(qrRef.current);
      if (!pngFile) return;

      const downloadLink = document.createElement("a");
      downloadLink.download = `${fileName}.png`;
      downloadLink.href = pngFile;
      downloadLink.click();
    }, [fileName]);

    const printQr = useCallback(
      async (options?: QRGeneratorPrintOptions) => {
        const pngFile = await renderContainerSvgToPng(qrRef.current);
        if (!pngFile) return;

        const iframe = document.createElement("iframe");
        iframe.style.position = "fixed";
        iframe.style.right = "0";
        iframe.style.bottom = "0";
        iframe.style.width = "0";
        iframe.style.height = "0";
        iframe.style.border = "0";
        iframe.setAttribute("aria-hidden", "true");
        document.body.appendChild(iframe);

        const doc = iframe.contentWindow?.document;
        if (!doc) {
          iframe.remove();
          return;
        }

        const safeTitle = options?.title ? escapeHtml(options.title) : "";
        const safeSubtitle = options?.subtitle
          ? escapeHtml(options.subtitle)
          : "";
        const safeUrl = escapeHtml(value);

        doc.open();
        doc.write(`<!DOCTYPE html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <title>${safeTitle || "Código QR"}</title>
    <style>
      @page { margin: 18mm; }
      body {
        margin: 0;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        color: #0f172a;
        display: flex;
        min-height: 100vh;
        align-items: center;
        justify-content: center;
        background: #ffffff;
      }
      .sheet {
        text-align: center;
        max-width: 440px;
        width: 100%;
        padding: 32px;
        border: 1px solid #e2e8f0;
        border-radius: 16px;
      }
      h1 {
        margin: 0 0 8px;
        font-size: 22px;
        font-weight: 600;
      }
      .subtitle {
        margin: 0 0 24px;
        font-size: 14px;
        color: #475569;
      }
      img {
        display: block;
        margin: 0 auto 20px;
        width: 280px;
        height: 280px;
        object-fit: contain;
      }
      .url {
        margin: 0;
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        font-size: 12px;
        color: #334155;
        word-break: break-all;
      }
    </style>
  </head>
  <body>
    <main class="sheet">
      ${safeTitle ? `<h1>${safeTitle}</h1>` : ""}
      ${safeSubtitle ? `<p class="subtitle">${safeSubtitle}</p>` : ""}
      <img src="${pngFile}" alt="${safeTitle || "Código QR"}" />
      <p class="url">${safeUrl}</p>
    </main>
  </body>
</html>`);
        doc.close();

        const cleanup = () => {
          iframe.remove();
        };

        const triggerPrint = () => {
          const win = iframe.contentWindow;
          if (!win) {
            cleanup();
            return;
          }
          win.addEventListener("afterprint", cleanup, { once: true });
          win.focus();
          win.print();
          window.setTimeout(cleanup, 60_000);
        };

        const imgEl = doc.querySelector("img");
        if (imgEl && !imgEl.complete) {
          imgEl.onload = triggerPrint;
          imgEl.onerror = cleanup;
        } else {
          window.setTimeout(triggerPrint, 50);
        }
      },
      [value],
    );

    useImperativeHandle(
      ref,
      () => ({
        downloadPng,
        printQr,
      }),
      [downloadPng, printQr],
    );

    return (
      <div className="flex w-full min-w-0 flex-col items-center gap-4">
        {/* Mantenemos el div contenedor para que la lógica de descarga encuentre el SVG */}
        <div
          ref={qrRef}
          className="mx-auto flex w-full max-w-full justify-center"
        >
          <ReactQRCode
            finderPatternInnerSettings={{
              style: "outpoint-lg",
              color: innerColor,
            }}
            finderPatternOuterSettings={{
              style: "outpoint-lg",
              color: outerColor,
            }}
            dataModulesSettings={{
              style: "leaf",
              color: moduleColor,
              size: 0.9,
            }}
            value={value}
            size={size}
            background={bgColor}
            svgProps={{ style: { maxWidth: "100%", height: "auto" } }}
            imageSettings={{
              src: imageSrc,
              width: 60,
              height: 40,
              excavate: true,
              opacity: 0.9,
            }}
          />
        </div>

        {showLink && (
          <a
            href={value}
            target="_blank"
            rel="noopener noreferrer"
            className="min-w-0 max-w-full break-all text-center text-sm text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground"
            data-tour={linkDataTour}
          >
            {value}
          </a>
        )}

        {showDownloadButton && (
          <Button
            type="button"
            onClick={downloadPng}
            variant="outline"
            className="w-full gap-2 border-border/60 bg-card text-card-foreground transition-colors hover:border-primary/50 hover:bg-accent hover:text-accent-foreground"
            data-tour={buttonDataTour}
          >
            <Download className="h-4 w-4" />
            Descargar QR
          </Button>
        )}
      </div>
    );
  },
);

export default QRGenerator;
