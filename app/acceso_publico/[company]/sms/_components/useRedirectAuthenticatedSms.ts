"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "@/contexts/AuthContext";
import { fetchUserLocations } from "@/hooks/sistema/usuario/useGetUserLocations";
import { useCompanyStore } from "@/stores/CompanyStore";

function readStationHistory(companyId: number | string): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem("company-station-history");
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, string>;
    return parsed[String(companyId)] ?? null;
  } catch {
    return null;
  }
}

function saveStationHistory(companyId: number | string, stationId: string) {
  if (typeof window === "undefined") return;
  try {
    const raw = localStorage.getItem("company-station-history");
    const parsed = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    parsed[String(companyId)] = stationId;
    localStorage.setItem("company-station-history", JSON.stringify(parsed));
  } catch {
    // Silencioso si localStorage no está disponible.
  }
}

/**
 * Cuando un usuario con sesión iniciada (y acceso a la empresa del QR) abre una
 * ruta pública de `/acceso_publico/[company]/sms/*`, garantiza que `CompanyStore`
 * tenga tanto la empresa como una estación válida antes de redirigir a
 * `/[company]/general/reporte/...`, sin borrar el contexto de otras pestañas y
 * sin alterar las URLs impresas en los códigos QR.
 */
export function useRedirectAuthenticatedSms(
  company: string | undefined,
  authenticatedHref: string | null,
) {
  const router = useRouter();
  const { user, isAuthenticated, loading } = useAuth();
  const [isRedirecting, setIsRedirecting] = useState(false);

  const matchedCompany = useMemo(() => {
    if (!user || !company) return null;

    return (
      user.companies?.find(
        (item) => item.slug?.toLowerCase() === company.toLowerCase(),
      ) ?? null
    );
  }, [user, company]);

  const canAttemptRedirect =
    !loading &&
    isAuthenticated &&
    Boolean(user) &&
    Boolean(company) &&
    Boolean(authenticatedHref) &&
    matchedCompany !== null;

  useEffect(() => {
    if (!canAttemptRedirect || !matchedCompany || !authenticatedHref) return;

    let cancelled = false;

    const resolveAndRedirect = async () => {
      setIsRedirecting(true);

      // Re-hidrata desde localStorage por si el usuario inició sesión o eligió
      // empresa/estación en otra pestaña mientras esta estaba abierta.
      await useCompanyStore.persist.rehydrate();
      if (cancelled) return;

      const { selectedCompany, selectedStation, setCompanyAndStation } =
        useCompanyStore.getState();

      const sameCompany =
        selectedCompany?.slug?.toLowerCase() ===
        matchedCompany.slug.toLowerCase();

      // Si ya está en la misma empresa con estación seleccionada, no tocamos
      // el store ni invalidamos nada.
      if (sameCompany && selectedStation) {
        router.replace(authenticatedHref);
        return;
      }

      // Si viene de otra empresa o sin estación, resolvemos una estación válida
      // antes de navegar para que el menú y el selector no queden vacíos.
      try {
        const locations = await fetchUserLocations(matchedCompany.slug);
        if (cancelled) return;

        if (!locations?.length) {
          // Sin estaciones asignadas en esa empresa: dejar usar la vista pública
          // sin romper el store de la sesión actual.
          setIsRedirecting(false);
          return;
        }

        const rememberedStation = readStationHistory(matchedCompany.id);
        const preferred =
          (rememberedStation &&
            locations.find((loc) => String(loc.id) === rememberedStation)) ||
          locations.find((loc) => loc.isMainBase) ||
          locations[0];

        const stationId = String(preferred.id);
        setCompanyAndStation(matchedCompany, stationId);
        saveStationHistory(matchedCompany.id, stationId);
        router.replace(authenticatedHref);
      } catch {
        if (!cancelled) {
          setIsRedirecting(false);
        }
      }
    };

    void resolveAndRedirect();

    return () => {
      cancelled = true;
    };
  }, [canAttemptRedirect, matchedCompany, authenticatedHref, router]);

  return {
    isCheckingSession: loading,
    isRedirecting,
  };
}
