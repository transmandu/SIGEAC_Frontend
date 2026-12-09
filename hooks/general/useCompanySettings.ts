import axiosInstance from "@/lib/axios";
import { DEFAULT_QUARANTINE_LEGAL_DAYS } from "@/lib/warehouse/quarantine";
import { useCompanyStore } from "@/stores/CompanyStore";
import { useQuery } from "@tanstack/react-query";

export type CompanySettings = {
  quarantine_legal_days?: string | number;
  /** Zona con que se MUESTRAN las fechas; el guardado siempre es UTC. */
  timezone?: string;
  /** Meses de anticipación al vencimiento estimado con que alertan los ítems de Planificación en horas o ciclos. */
  alert_advance_months?: string | number;
  /** IDs de usuarios designados como Administradores de Biblioteca en esta compañía. */
  library_admin_user_ids?: number[];
  /** Cuota máxima de almacenamiento de la Biblioteca Digital, en GB. */
  library_max_storage_gb?: string | number;
  /** Tamaño máximo por archivo de video en la Biblioteca Digital, en MB. */
  library_max_video_mb?: string | number;
};

/** Lo que responde el backend cuando la compañía no ha fijado la anticipación. */
export const DEFAULT_ALERT_ADVANCE_MONTHS = 4;
export const MIN_ALERT_ADVANCE_MONTHS = 1;
export const MAX_ALERT_ADVANCE_MONTHS = 24;

export const DEFAULT_LIBRARY_MAX_STORAGE_GB = 50;
export const MIN_LIBRARY_MAX_STORAGE_GB = 1;
export const MAX_LIBRARY_MAX_STORAGE_GB = 5000;

export const DEFAULT_LIBRARY_MAX_VIDEO_MB = 200;
export const MIN_LIBRARY_MAX_VIDEO_MB = 10;
export const MAX_LIBRARY_MAX_VIDEO_MB = 2048;

const fetchCompanySettings = async (
  company?: string,
): Promise<CompanySettings> => {
  const { data } = await axiosInstance.get(`/${company}/company-settings`);
  return data;
};

export const useCompanySettings = () => {
  const { selectedCompany } = useCompanyStore();

  return useQuery<CompanySettings>({
    queryKey: ["company-settings", selectedCompany?.slug],
    queryFn: () => fetchCompanySettings(selectedCompany?.slug),
    // Cambian muy rara vez y varias vistas los piden a la vez.
    staleTime: 1000 * 60 * 30,
    enabled: !!selectedCompany?.slug,
  });
};

/**
 * El plazo listo para calcular, sin que cada vista tenga que resolver el
 * fallback ni convertir el string que devuelve la tabla clave/valor.
 */
export const useQuarantineLegalDays = () => {
  const { data } = useCompanySettings();

  const parsed = Number(data?.quarantine_legal_days);

  return Number.isFinite(parsed) && parsed > 0
    ? parsed
    : DEFAULT_QUARANTINE_LEGAL_DAYS;
};

/** IDs de usuarios designados como Administradores de Biblioteca en la compañía activa. */
export const useLibraryAdminUserIds = (): number[] => {
  const { data } = useCompanySettings();
  const raw = data?.library_admin_user_ids;

  if (!Array.isArray(raw)) return [];

  return raw
    .map((id) => Number(id))
    .filter((id) => Number.isFinite(id) && id > 0);
};

/**
 * Determina si el usuario actual tiene privilegios de Administrador de Biblioteca:
 * rol `SUPERUSER` o incluido en `company_settings.library_admin_user_ids`.
 */
export const isUserLibraryAdmin = (
  user:
    | {
        id?: number | string;
        is_superuser?: boolean;
        roles?: { name: string }[];
      }
    | null
    | undefined,
  libraryAdminUserIds: number[],
): boolean => {
  if (!user) return false;

  const isSuperUser =
    Boolean(user.is_superuser) ||
    (user.roles?.some((role) => role.name.toUpperCase() === "SUPERUSER") ??
      false);

  if (isSuperUser) return true;

  const userId = Number(user.id);
  return Number.isFinite(userId) && libraryAdminUserIds.includes(userId);
};

export const useLibraryMaxVideoMb = (): number => {
  const { data } = useCompanySettings();
  const parsed = Number(data?.library_max_video_mb);
  return Number.isFinite(parsed) &&
    parsed >= MIN_LIBRARY_MAX_VIDEO_MB &&
    parsed <= MAX_LIBRARY_MAX_VIDEO_MB
    ? parsed
    : DEFAULT_LIBRARY_MAX_VIDEO_MB;
};
