"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { isAxiosError } from "axios";
import { CheckCircle2, Loader2, ShieldAlert } from "lucide-react";

import { useAuth } from "@/contexts/AuthContext";
import { fetchUserLocations } from "@/hooks/sistema/usuario/useGetUserLocations";
import axiosInstance from "@/lib/axios";
import { notifyError } from "@/lib/notify-error";
import { useCompanyStore } from "@/stores/CompanyStore";

import {
  readDeviceSubmissionLock,
  writeDeviceSubmissionLock,
} from "./_components/device-submission-lock";
import {
  OnboardingStatusCard,
  type PublicOnboardingInfo,
} from "./_components/OnboardingStatusCard";
import { PublicOnboardingForm } from "./_components/PublicOnboardingForm";

export default function PublicEmployeeOnboardingPage() {
  const params = useParams<{ company: string; token: string }>();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  const company = params?.company ?? "";
  const token = params?.token ?? "";

  const [infoLoading, setInfoLoading] = useState(true);
  const [info, setInfo] = useState<PublicOnboardingInfo | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const fetchInfo = useCallback(async (): Promise<PublicOnboardingInfo> => {
    if (!company || !token) {
      return {
        status: "not_found",
        session_action: "none",
        company: null,
      };
    }

    try {
      const { data } = await axiosInstance.get<PublicOnboardingInfo>(
        `/${company}/public/employee-onboarding/${token}`,
      );
      return data;
    } catch (error) {
      if (isAxiosError(error) && error.response?.status === 404) {
        const body = error.response.data as
          Partial<PublicOnboardingInfo> | undefined;
        return {
          status: "not_found",
          session_action: "none",
          company: body?.company ?? null,
        };
      }

      notifyError(error, { action: "verificar el enlace de registro" });
      return {
        status: "not_found",
        session_action: "none",
        company: null,
      };
    }
  }, [company, token]);

  useEffect(() => {
    if (authLoading) return;

    let cancelled = false;
    const syncState = () => {
      void fetchInfo().then((data) => {
        if (cancelled) return;
        setInfo(data);
        if (
          data.status === "already_submitted" ||
          readDeviceSubmissionLock(company, token, data.link_updated_at)
        ) {
          setSubmitted(true);
        }
        setInfoLoading(false);
      });
    };

    syncState();

    // Si el navegador restaura la página desde bfcache al pulsar «Atrás»,
    // revalida el estado para impedir volver a mostrar el formulario enviado.
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        syncState();
      }
    };

    window.addEventListener("pageshow", handlePageShow);
    return () => {
      cancelled = true;
      window.removeEventListener("pageshow", handlePageShow);
    };
  }, [authLoading, company, fetchInfo, token]);

  useEffect(() => {
    if (!info) return;

    const targetPath =
      info.session_action === "open_create_form" && info.redirect_path
        ? info.redirect_path
        : info.session_action === "redirect_dashboard"
          ? info.redirect_path || `/${company}/dashboard`
          : user && info.session_action === "none"
            ? `/${company}/dashboard`
            : null;

    if (!targetPath) return;

    let cancelled = false;

    const syncCompanyAndRedirect = async () => {
      await useCompanyStore.persist.rehydrate();
      if (cancelled) return;

      const matchedCompany =
        user?.companies?.find(
          (item) => item.slug?.toLowerCase() === company.toLowerCase(),
        ) ?? null;

      if (matchedCompany) {
        const { selectedCompany, selectedStation, setCompanyAndStation } =
          useCompanyStore.getState();

        const sameCompany =
          selectedCompany?.slug?.toLowerCase() ===
          matchedCompany.slug.toLowerCase();

        if (!sameCompany || !selectedStation) {
          try {
            const locations = await fetchUserLocations(matchedCompany.slug);
            if (cancelled) return;

            if (locations?.length) {
              let rememberedStation: string | null = null;
              try {
                const raw = localStorage.getItem("company-station-history");
                if (raw) {
                  const parsed = JSON.parse(raw) as Record<string, string>;
                  rememberedStation = parsed[String(matchedCompany.id)] ?? null;
                }
              } catch {
                rememberedStation = null;
              }

              const preferred =
                (rememberedStation &&
                  locations.find(
                    (loc) => String(loc.id) === rememberedStation,
                  )) ||
                locations.find((loc) => loc.isMainBase) ||
                locations[0];

              setCompanyAndStation(matchedCompany, String(preferred.id));
            }
          } catch {
            // Si falla la consulta, continúa la navegación normal.
          }
        }
      }

      if (!cancelled) {
        router.replace(targetPath);
      }
    };

    void syncCompanyAndRedirect();

    return () => {
      cancelled = true;
    };
  }, [company, info, router, user]);

  if (authLoading || infoLoading || !info) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-4 py-10">
        <div className="flex flex-col items-center gap-3 text-center">
          <Loader2 className="size-7 animate-spin text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            Verificando enlace de registro...
          </p>
        </div>
      </div>
    );
  }

  if (info.session_action !== "none" || user) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-4 py-10">
        <div className="flex flex-col items-center gap-3 text-center">
          <Loader2 className="size-7 animate-spin text-primary" />
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
            {info.session_action === "open_create_form"
              ? "Abriendo registro de empleados..."
              : "Redirigiendo a su panel..."}
          </p>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-4 py-10">
        <OnboardingStatusCard
          icon={CheckCircle2}
          tone="emerald"
          title="Información enviada correctamente"
          description="Sus datos personales fueron enviados a Recursos Humanos. Una vez revisados, completarán su ficha laboral en el sistema."
        />
      </div>
    );
  }

  if (info.status === "disabled") {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-4 py-10">
        <OnboardingStatusCard
          icon={ShieldAlert}
          tone="amber"
          title="Registro deshabilitado"
          description="Este enlace de registro no está habilitado en este momento. Comuníquese con Recursos Humanos si necesita enviar sus datos."
        />
      </div>
    );
  }

  if (info.status !== "active") {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-4 py-10">
        <OnboardingStatusCard
          icon={ShieldAlert}
          tone="slate"
          title="Enlace no válido"
          description="No encontramos un enlace de registro activo con esta dirección. Verifique que esté completo o solicítelo a Recursos Humanos."
        />
      </div>
    );
  }

  return (
    <div className="px-4 py-8 sm:px-8 lg:py-10">
      <PublicOnboardingForm
        company={company}
        token={token}
        companyName={info.company?.name}
        onSuccess={() => {
          writeDeviceSubmissionLock(company, token, info.link_updated_at);
          if (typeof window !== "undefined") {
            window.history.replaceState(null, "", window.location.href);
          }
          setSubmitted(true);
        }}
        onDisabled={() =>
          setInfo((prev) => (prev ? { ...prev, status: "disabled" } : prev))
        }
      />
    </div>
  );
}
