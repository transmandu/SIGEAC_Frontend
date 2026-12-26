"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { HardDrive } from "lucide-react";

import {
  fieldClass,
  hintClass,
} from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import {
  PanelSection,
  PanelStaticLabel,
} from "@/components/forms/PanelSection";
import { TagBadge } from "@/components/misc/TagBadge";
import { Input } from "@/components/ui/input";
import {
  MAX_LIBRARY_MAX_STORAGE_GB,
  MAX_LIBRARY_MAX_VIDEO_MB,
  MIN_LIBRARY_MAX_STORAGE_GB,
  MIN_LIBRARY_MAX_VIDEO_MB,
} from "@/hooks/general/useCompanySettings";
import libraryService from "@/lib/libraryService";
import { cn } from "@/lib/utils";
import { SaveRow } from "./SaveRow";

function formatStorageBytes(bytes: number) {
  if (bytes <= 0) return "0 MB";
  if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
  if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

interface LibraryStoragePanelProps {
  companySlug: string | undefined;
  storedStorageGb: number;
  storedVideoMb: number;
  saving: boolean;
  onSave: (payload: {
    library_max_storage_gb: number;
    library_max_video_mb: number;
  }) => Promise<void>;
}

export function LibraryStoragePanel({
  companySlug,
  storedStorageGb,
  storedVideoMb,
  saving,
  onSave,
}: LibraryStoragePanelProps) {
  const [storageGbEdit, setStorageGbEdit] = useState<string | null>(null);
  const [videoMbEdit, setVideoMbEdit] = useState<string | null>(null);

  const { data: storageStats } = useQuery({
    queryKey: ["library-storage-stats", companySlug],
    queryFn: () => libraryService.getStorageStats(companySlug!),
    enabled: !!companySlug,
    staleTime: 60_000,
  });

  const storageGb = storageGbEdit ?? String(storedStorageGb);
  const videoMb = videoMbEdit ?? String(storedVideoMb);

  const parsedStorageGb = Number(storageGb);
  const parsedVideoMb = Number(videoMb);

  const storageGbValid =
    storageGb !== "" &&
    Number.isInteger(parsedStorageGb) &&
    parsedStorageGb >= MIN_LIBRARY_MAX_STORAGE_GB &&
    parsedStorageGb <= MAX_LIBRARY_MAX_STORAGE_GB;

  const videoMbValid =
    videoMb !== "" &&
    Number.isInteger(parsedVideoMb) &&
    parsedVideoMb >= MIN_LIBRARY_MAX_VIDEO_MB &&
    parsedVideoMb <= MAX_LIBRARY_MAX_VIDEO_MB;

  const storageDirty =
    storageGbValid &&
    videoMbValid &&
    (parsedStorageGb !== storedStorageGb || parsedVideoMb !== storedVideoMb);

  const saveLibraryStorage = async () => {
    if (!storageDirty) return;

    try {
      await onSave({
        library_max_storage_gb: parsedStorageGb,
        library_max_video_mb: parsedVideoMb,
      });
      setStorageGbEdit(null);
      setVideoMbEdit(null);
    } catch {
      // El aviso lo muestra la mutación; los valores escritos se conservan.
    }
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void saveLibraryStorage();
      }}
    >
      <PanelSection
        icon={HardDrive}
        title="Almacenamiento de Biblioteca"
        hint="Cuota total de la biblioteca y tamaño máximo por archivo de video para proteger el espacio del servidor."
        action={
          storageStats && (
            <TagBadge
              tone={
                storageStats.active_video_disk !== "local" ? "emerald" : "slate"
              }
            >
              {storageStats.active_video_disk !== "local"
                ? `Videos en ${storageStats.active_video_disk_label || storageStats.active_video_disk}`
                : "Videos en disco local"}
            </TagBadge>
          )
        }
      >
        <div className="space-y-4">
          {storageStats && (
            <div className="space-y-2 rounded-lg border bg-muted/20 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-medium text-foreground">
                  Uso actual:{" "}
                  <span className="tabular-nums">
                    {formatStorageBytes(storageStats.used_bytes)}
                  </span>{" "}
                  de{" "}
                  <span className="tabular-nums">
                    {storageStats.limit_gb} GB
                  </span>
                </span>
                <span className="tabular-nums text-muted-foreground">
                  {storageStats.usage_percent} % · Videos:{" "}
                  {formatStorageBytes(storageStats.video_bytes)} · Documentos:{" "}
                  {formatStorageBytes(storageStats.document_bytes)}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className={cn(
                    "h-full transition-all",
                    storageStats.at_limit
                      ? "bg-rose-500"
                      : storageStats.near_limit
                        ? "bg-amber-500"
                        : "bg-emerald-500",
                  )}
                  style={{
                    width: `${Math.min(100, storageStats.usage_percent)}%`,
                  }}
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <PanelStaticLabel>
                Cuota máxima de la biblioteca (GB)
              </PanelStaticLabel>
              <Input
                inputMode="numeric"
                value={storageGb}
                onChange={(event) => {
                  const raw = event.target.value;
                  if (/^\d*$/.test(raw)) setStorageGbEdit(raw);
                }}
                aria-invalid={!storageGbValid}
                disabled={saving}
                className={cn(fieldClass, "tabular-nums")}
              />
              <p className={cn(hintClass, "mt-1.5")}>
                Entre {MIN_LIBRARY_MAX_STORAGE_GB} y{" "}
                {MAX_LIBRARY_MAX_STORAGE_GB} GB. Incluye archivos en papelera
                hasta su purga.
              </p>
            </div>

            <div>
              <PanelStaticLabel>
                Tamaño máximo por video (MB)
              </PanelStaticLabel>
              <Input
                inputMode="numeric"
                value={videoMb}
                onChange={(event) => {
                  const raw = event.target.value;
                  if (/^\d*$/.test(raw)) setVideoMbEdit(raw);
                }}
                aria-invalid={!videoMbValid}
                disabled={saving}
                className={cn(fieldClass, "tabular-nums")}
              />
              <p className={cn(hintClass, "mt-1.5")}>
                Entre {MIN_LIBRARY_MAX_VIDEO_MB} y {MAX_LIBRARY_MAX_VIDEO_MB} MB
                por video (MP4, WEBM, MOV o M4V).
              </p>
            </div>
          </div>

          <SaveRow
            dirty={storageDirty}
            saving={saving}
            onDiscard={() => {
              setStorageGbEdit(null);
              setVideoMbEdit(null);
            }}
          />
        </div>
      </PanelSection>
    </form>
  );
}
