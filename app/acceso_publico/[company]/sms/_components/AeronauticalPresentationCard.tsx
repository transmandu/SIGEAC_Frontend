"use client";

import Image from "next/image";

interface PresentationCardProps {
  company: string;
  mode?: "authenticated" | "public";
}

const AeronauticalPresentationCard = ({
  company,
  mode = "public",
}: PresentationCardProps) => {
  const storageBaseUrl = process.env.NEXT_PUBLIC_STORAGE_BASE_URL;
  const Heading = mode === "authenticated" ? "h2" : "h1";

  return (
    <section className="mb-6 w-full sm:mb-8">
      <div className="relative overflow-hidden rounded-xl border border-slate-200 shadow-sm dark:border-slate-700/60">
        <div className="relative flex min-h-85 w-full flex-col justify-between gap-6 p-4 sm:min-h-115 sm:p-8 lg:min-h-145 lg:p-10">
          <Image
            src={`${storageBaseUrl}images/sms/sms_airplane_page.png`}
            alt="Portada del Sistema de Gestión de Seguridad Operacional"
            fill
            priority
            className="object-cover object-center"
          />

          <div className="absolute inset-0 bg-linear-to-r from-slate-950/35 via-transparent to-transparent" />
          <div className="absolute inset-0 bg-linear-to-t from-slate-950/65 via-transparent to-transparent" />

          <div className="relative z-10">
            <div className="inline-flex items-center rounded-md border border-white/20 bg-slate-950/45 px-3 py-1 text-xs font-medium text-white/95 backdrop-blur-md">
              Portal SMS Aeronáutico
            </div>
          </div>

          <div className="relative z-10 lg:ml-auto">
            <div className="max-w-md rounded-xl border border-white/15 bg-slate-950/50 p-4 text-white shadow-lg backdrop-blur-md sm:p-6">
              <p className="text-xs font-medium tracking-wider text-slate-200">
                {company.toUpperCase()}
              </p>
              <Heading className="mt-2 text-xl font-semibold leading-tight sm:text-3xl">
                Sistema de Gestión de Seguridad Operacional
              </Heading>
              <p className="mt-2.5 text-sm leading-6 text-slate-200">
                Consulte las políticas, estrategias, boletines y canales de
                reporte para promover una operación segura.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default AeronauticalPresentationCard;
