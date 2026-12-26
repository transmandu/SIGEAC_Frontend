"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { FileText, Shield } from "lucide-react";

import { Button } from "@/components/ui/button";

interface PresentationCardProps {
  company: string;
  mode?: "authenticated" | "public";
}

const AirlinePresentationCard = ({
  company,
  mode = "public",
}: PresentationCardProps) => {
  const router = useRouter();
  const storageBaseUrl = process.env.NEXT_PUBLIC_STORAGE_BASE_URL;
  const Heading = mode === "authenticated" ? "h2" : "h1";

  const voluntaryHref =
    mode === "authenticated"
      ? `/${company}/general/reporte/voluntario`
      : `/acceso_publico/${company}/sms/crear_reporte/voluntario`;

  const obligatoryHref =
    mode === "authenticated"
      ? `/${company}/general/reporte/obligatorio`
      : `/acceso_publico/${company}/sms/crear_reporte/obligatorio`;

  return (
    <div className="mb-6 w-full sm:mb-8">
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-700/60 dark:bg-slate-900/60">
        <div className="grid grid-cols-1 gap-0 lg:grid-cols-2">
          {/* Sección de Imagen */}
          <div className="relative min-h-64 sm:min-h-75 lg:min-h-full">
            <Image
              src={`${storageBaseUrl}images/sms/LOGO_TMD.png`}
              alt="Logo Transmandu"
              fill
              className="object-cover"
              priority
            />
            <div className="absolute inset-0 bg-linear-to-r from-blue-900/75 via-blue-900/40 to-transparent" />

            <div className="absolute bottom-4 left-4 right-4 text-white lg:bottom-8 lg:left-8 lg:right-auto lg:max-w-md">
              <Heading className="mb-2 text-xl font-semibold tracking-tight sm:text-2xl lg:text-3xl">
                Sistema de Gestión de Seguridad Operacional
              </Heading>
              <p className="max-w-md text-xs opacity-90 sm:text-sm lg:text-base">
                Comprometidos con la excelencia operacional y la seguridad de
                nuestros procesos.
              </p>
            </div>
          </div>

          {/* Contenido y botones */}
          <div className="flex flex-col justify-center p-4 sm:p-6 lg:p-8">
            <div className="mb-6 space-y-3">
              <h2 className="text-xl font-semibold tracking-tight lg:text-2xl">
                Bienvenido al Portal SMS
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground lg:text-base">
                Este sistema está diseñado para mantener los más altos
                estándares de seguridad operacional en todas nuestras
                actividades. Explore nuestras políticas, procedimientos y
                recursos disponibles.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Button
                type="button"
                onClick={() => router.push(voluntaryHref)}
                className="flex h-10 items-center gap-2 bg-blue-600 text-white transition-colors hover:bg-blue-700"
              >
                <FileText className="size-4" />
                Reporte voluntario
              </Button>

              <Button
                type="button"
                onClick={() => router.push(obligatoryHref)}
                variant="outline"
                className="flex h-10 items-center gap-2 border-blue-600/50 text-blue-700 transition-colors hover:bg-blue-50 dark:border-blue-400/50 dark:text-blue-300 dark:hover:bg-blue-950/30"
              >
                <Shield className="size-4" />
                Reporte obligatorio
              </Button>
            </div>

            {/* Información adicional */}
            <div className="mt-6 border-t border-border/60 pt-5">
              <div className="grid grid-cols-2 gap-4 text-center">
                <div>
                  <div className="text-2xl font-semibold tabular-nums text-blue-600 dark:text-blue-400">
                    6
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Planes de emergencia
                  </div>
                </div>
                <div>
                  <div className="text-2xl font-semibold tabular-nums text-blue-600 dark:text-blue-400">
                    4
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Áreas de estrategia
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AirlinePresentationCard;
