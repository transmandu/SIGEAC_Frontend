"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  BellRing,
  BookOpen,
  Clock,
  HardDrive,
  Loader2,
  Search,
  ShieldAlert,
  TriangleAlert,
} from "lucide-react";

import { useUpdateCompanySettings } from "@/actions/sistema/company_settings/actions";
import {
  fieldClass,
  hintClass,
} from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import { OptionCombobox } from "@/components/forms/general/OptionCombobox";
import {
  PanelSection,
  PanelStaticLabel,
} from "@/components/forms/PanelSection";
import { SettingsListPage } from "@/components/layout/SettingsListPage";
import ProtectedLayout from "@/components/layout/ProtectedLayout";
import { EmptyState } from "@/components/misc/EmptyState";
import { TagBadge } from "@/components/misc/TagBadge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetEmployeesByCompany } from "@/hooks/ajustes/empleados/useGetEmployees";
import { useGetUsers } from "@/hooks/sistema/usuario/useGetUsers";
import {
  DEFAULT_ALERT_ADVANCE_MONTHS,
  DEFAULT_LIBRARY_MAX_STORAGE_GB,
  DEFAULT_LIBRARY_MAX_VIDEO_MB,
  MAX_ALERT_ADVANCE_MONTHS,
  MAX_LIBRARY_MAX_STORAGE_GB,
  MAX_LIBRARY_MAX_VIDEO_MB,
  MIN_ALERT_ADVANCE_MONTHS,
  MIN_LIBRARY_MAX_STORAGE_GB,
  MIN_LIBRARY_MAX_VIDEO_MB,
  useCompanySettings,
} from "@/hooks/general/useCompanySettings";
import libraryService from "@/lib/libraryService";
import { useNow } from "@/hooks/useNow";
import { DEFAULT_TIMEZONE, formatInstant } from "@/lib/date";
import { fullName } from "@/lib/person-name";
import { DEFAULT_QUARANTINE_LEGAL_DAYS } from "@/lib/warehouse/quarantine";
import { cn } from "@/lib/utils";
import { useCompanyStore } from "@/stores/CompanyStore";

const MIN_DAYS = 1;
const MAX_DAYS = 365;

/**
 * Las zonas que la empresa puede necesitar. UTC de primero porque es el
 * default: mientras nadie elija, la pantalla dice lo que hay guardado.
 */
const TIMEZONES = [
  { id: "UTC", label: "UTC (hora guardada, sin conversión)" },
  { id: "America/Caracas", label: "Caracas (UTC−4)" },
  { id: "America/Bogota", label: "Bogotá / Lima / Panamá (UTC−5)" },
  { id: "America/New_York", label: "Nueva York / Miami (UTC−5/−4)" },
  { id: "America/Santo_Domingo", label: "Santo Domingo (UTC−4)" },
  { id: "America/La_Paz", label: "La Paz (UTC−4)" },
  { id: "America/Santiago", label: "Santiago (UTC−4/−3)" },
  { id: "America/Argentina/Buenos_Aires", label: "Buenos Aires (UTC−3)" },
  { id: "America/Sao_Paulo", label: "São Paulo (UTC−3)" },
  { id: "America/Mexico_City", label: "Ciudad de México (UTC−6)" },
  { id: "Europe/Madrid", label: "Madrid (UTC+1/+2)" },
];

/** Reloj de la vista previa: avanza solo, y aislado para no repintar el formulario cada segundo. */
function ZoneClock({ timezone }: { timezone: string }) {
  const now = useNow(1000);

  const rows = [
    {
      label: "En la zona elegida",
      value: formatInstant(now, timezone, "dd/MM/yyyy HH:mm:ss"),
    },
    {
      label: "Hora guardada (UTC)",
      value: formatInstant(now, "UTC", "dd/MM/yyyy HH:mm:ss"),
    },
  ];

  return (
    <dl className="divide-y rounded-lg border bg-muted/20 text-sm">
      {rows.map(({ label, value }, index) => (
        <div
          key={label}
          className="flex items-center justify-between gap-3 px-3 py-2"
        >
          <dt className="text-muted-foreground">{label}</dt>
          <dd
            className={cn(
              "tabular-nums",
              index === 0
                ? "font-semibold text-foreground"
                : "text-muted-foreground",
            )}
          >
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Pie de cada panel: siempre presente para que el panel no cambie de alto al editar. */
function SaveRow({
  dirty,
  saving,
  onDiscard,
}: {
  dirty: boolean;
  saving: boolean;
  onDiscard: () => void;
}) {
  return (
    <div className="flex justify-end gap-2 border-t pt-4 max-sm:flex-col-reverse max-sm:[&>button]:w-full">
      <Button
        type="button"
        variant="outline"
        disabled={!dirty || saving}
        onClick={onDiscard}
      >
        Descartar
      </Button>
      <Button type="submit" disabled={!dirty || saving} className="min-w-35">
        {saving ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          "Guardar cambios"
        )}
      </Button>
    </div>
  );
}

const CompanyParametersPage = () => {
  const { selectedCompany } = useCompanyStore();
  const { data: settings, isLoading, isError, refetch } = useCompanySettings();
  const { data: employees = [], isLoading: loadingEmployees } =
    useGetEmployeesByCompany(selectedCompany?.slug);
  const { data: users = [], isLoading: loadingUsers } = useGetUsers();
  const loadingCandidates = loadingEmployees || loadingUsers;
  const { updateCompanySettings } = useUpdateCompanySettings();
  const saving = updateCompanySettings.isPending;

  // Lo que el usuario escribió; mientras no toque el campo se muestra el valor
  // guardado, que llega de forma asíncrona.
  const [daysEdit, setDaysEdit] = useState<string | null>(null);
  const [timezoneEdit, setTimezoneEdit] = useState<string | null>(null);
  const [advanceEdit, setAdvanceEdit] = useState<string | null>(null);
  const [libraryAdminsEdit, setLibraryAdminsEdit] = useState<number[] | null>(
    null,
  );
  const [adminSearch, setAdminSearch] = useState("");
  const [storageGbEdit, setStorageGbEdit] = useState<string | null>(null);
  const [videoMbEdit, setVideoMbEdit] = useState<string | null>(null);

  const { data: storageStats } = useQuery({
    queryKey: ["library-storage-stats", selectedCompany?.slug],
    queryFn: () => libraryService.getStorageStats(selectedCompany!.slug),
    enabled: !!selectedCompany?.slug,
    staleTime: 60_000,
  });

  const storedAdvance = Number(
    settings?.alert_advance_months ?? DEFAULT_ALERT_ADVANCE_MONTHS,
  );
  const advance = advanceEdit ?? String(storedAdvance);
  const parsedAdvance = Number(advance);
  const advanceValid =
    advance !== "" &&
    Number.isInteger(parsedAdvance) &&
    parsedAdvance >= MIN_ALERT_ADVANCE_MONTHS &&
    parsedAdvance <= MAX_ALERT_ADVANCE_MONTHS;
  const advanceDirty =
    advanceEdit !== null && advanceValid && parsedAdvance !== storedAdvance;

  const saveAdvance = async () => {
    if (!advanceDirty) return;

    try {
      await updateCompanySettings.mutateAsync({
        alert_advance_months: parsedAdvance,
      });
      setAdvanceEdit(null);
    } catch {
      // El aviso lo muestra la mutación; el valor escrito se conserva.
    }
  };

  const storedDays = Number(
    settings?.quarantine_legal_days ?? DEFAULT_QUARANTINE_LEGAL_DAYS,
  );
  const storedTimezone = settings?.timezone ?? DEFAULT_TIMEZONE;

  const days = daysEdit ?? String(storedDays);
  const timezone = timezoneEdit ?? storedTimezone;

  const parsedDays = Number(days);
  const daysValid =
    days !== "" &&
    Number.isInteger(parsedDays) &&
    parsedDays >= MIN_DAYS &&
    parsedDays <= MAX_DAYS;
  const daysDirty = daysEdit !== null && daysValid && parsedDays !== storedDays;
  const timezoneDirty = timezone !== storedTimezone;

  const saveDays = async () => {
    if (!daysDirty) return;

    try {
      await updateCompanySettings.mutateAsync({
        quarantine_legal_days: parsedDays,
      });
      setDaysEdit(null);
    } catch {
      // El aviso lo muestra la mutación; el valor escrito se conserva.
    }
  };

  const saveTimezone = async () => {
    if (!timezoneDirty) return;

    try {
      await updateCompanySettings.mutateAsync({ timezone });
      setTimezoneEdit(null);
    } catch {
      // El aviso lo muestra la mutación; la zona elegida se conserva.
    }
  };

  const rawLibraryAdmins = settings?.library_admin_user_ids;
  const storedLibraryAdmins = useMemo(
    () =>
      Array.isArray(rawLibraryAdmins)
        ? rawLibraryAdmins
            .map((id) => Number(id))
            .filter((id) => Number.isFinite(id) && id > 0)
            .sort((a, b) => a - b)
        : [],
    [rawLibraryAdmins],
  );

  const libraryAdmins = libraryAdminsEdit ?? storedLibraryAdmins;
  const libraryAdminsDirty = useMemo(() => {
    if (libraryAdminsEdit === null) return false;
    const next = [...libraryAdminsEdit].sort((a, b) => a - b);
    if (next.length !== storedLibraryAdmins.length) return true;
    return next.some((id, idx) => id !== storedLibraryAdmins[idx]);
  }, [libraryAdminsEdit, storedLibraryAdmins]);

  const adminCandidates = useMemo(() => {
    const employeeByUserId = new Map<
      number,
      {
        name: string;
        jobTitle: string | null;
        department: string | null;
      }
    >();
    const inactiveEmployeeUserIds = new Set<number>();

    for (const emp of employees as any[]) {
      const uid = Number(emp.user_id ?? emp.user?.id);
      if (!Number.isFinite(uid) || uid <= 0) continue;

      if (emp.isActive === false) {
        inactiveEmployeeUserIds.add(uid);
        continue;
      }

      if (!employeeByUserId.has(uid)) {
        employeeByUserId.set(uid, {
          name: fullName(emp) || "Sin nombre",
          jobTitle: emp.job_title?.name ?? null,
          department: emp.department?.name ?? null,
        });
      }
    }

    const seen = new Set<number>();
    const list: {
      userId: number;
      name: string;
      username: string | null;
      email: string | null;
      jobTitle: string | null;
      department: string | null;
      isCompanyEmployee: boolean;
    }[] = [];

    for (const u of users as any[]) {
      if (u.isActive !== true) continue;
      const uid = Number(u.id);
      if (!Number.isFinite(uid) || uid <= 0 || seen.has(uid)) continue;
      if (inactiveEmployeeUserIds.has(uid) && !employeeByUserId.has(uid)) {
        continue;
      }
      seen.add(uid);

      const empInfo = employeeByUserId.get(uid);
      const userDisplayName =
        fullName(u) || u.username || u.email || `Usuario #${uid}`;

      list.push({
        userId: uid,
        name: empInfo?.name || userDisplayName,
        username: u.username ?? null,
        email: u.email ?? null,
        jobTitle: empInfo?.jobTitle ?? null,
        department: empInfo?.department ?? null,
        isCompanyEmployee: Boolean(empInfo),
      });
    }

    // Prioriza primero los empleados activos de esta compañía y luego el resto de usuarios activos.
    return list.sort((a, b) => {
      if (a.isCompanyEmployee !== b.isCompanyEmployee) {
        return a.isCompanyEmployee ? -1 : 1;
      }
      return a.name.localeCompare(b.name, "es");
    });
  }, [employees, users]);

  const visibleAdminCandidates = useMemo(() => {
    const q = adminSearch.trim().toLowerCase();
    if (!q) return adminCandidates;
    return adminCandidates.filter((c) =>
      [c.name, c.username, c.email, c.jobTitle, c.department].some((part) =>
        part?.toLowerCase().includes(q),
      ),
    );
  }, [adminCandidates, adminSearch]);

  const toggleLibraryAdmin = (userId: number) => {
    const next = libraryAdmins.includes(userId)
      ? libraryAdmins.filter((id) => id !== userId)
      : [...libraryAdmins, userId];
    setLibraryAdminsEdit(next);
  };

  const saveLibraryAdmins = async () => {
    if (!libraryAdminsDirty) return;

    try {
      await updateCompanySettings.mutateAsync({
        library_admin_user_ids: libraryAdmins,
      });
      setLibraryAdminsEdit(null);
    } catch {
      // El aviso lo muestra la mutación; la selección se conserva.
    }
  };

  const storedStorageGb = Number(
    settings?.library_max_storage_gb ?? DEFAULT_LIBRARY_MAX_STORAGE_GB,
  );
  const storedVideoMb = Number(
    settings?.library_max_video_mb ?? DEFAULT_LIBRARY_MAX_VIDEO_MB,
  );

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
      await updateCompanySettings.mutateAsync({
        library_max_storage_gb: parsedStorageGb,
        library_max_video_mb: parsedVideoMb,
      });
      setStorageGbEdit(null);
      setVideoMbEdit(null);
    } catch {
      // El aviso lo muestra la mutación; los valores escritos se conservan.
    }
  };

  const formatStorageBytes = (bytes: number) => {
    if (bytes <= 0) return "0 MB";
    if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
    if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  };

  // La zona elegida puede no estar en la lista corta (se guardó por otro medio).
  const timezoneOptions = TIMEZONES.some((zone) => zone.id === timezone)
    ? TIMEZONES
    : [{ id: timezone, label: timezone }, ...TIMEZONES];

  return (
    <ProtectedLayout roles={["SUPERUSER"]}>
      <SettingsListPage
        loading={!selectedCompany?.slug || (isLoading && !isError)}
        loadingProgress={{
          completed:
            Number(Boolean(selectedCompany?.slug)) +
            Number(!isLoading || isError),
          total: 2,
        }}
        title="Parámetros de la empresa"
        heading="Parámetros de la empresa"
        description="Reglas que rigen el cálculo y las alertas de todo el sistema, como el plazo de cuarentena, la anticipación de las alertas de planificación y la zona horaria. Solo un superusuario puede cambiarlas."
      >
        {isError ? (
          <PanelSection
            icon={TriangleAlert}
            title="No se pudieron cargar los parámetros"
          >
            <EmptyState
              icon={TriangleAlert}
              tone="error"
              title="No se pudieron cargar los parámetros"
              description="Revise su conexión e inténtelo de nuevo."
              action={
                <Button variant="outline" onClick={() => refetch()}>
                  Reintentar
                </Button>
              }
              className="py-6"
            />
          </PanelSection>
        ) : isLoading ? (
          <div className="grid gap-4 lg:grid-cols-2">
            <Skeleton className="h-64 rounded-xl" />
            <Skeleton className="h-64 rounded-xl" />
            <Skeleton className="h-64 rounded-xl" />
          </div>
        ) : (
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void saveDays();
              }}
            >
              <PanelSection
                icon={ShieldAlert}
                title="Plazo legal de cuarentena"
                hint="Cuántos días puede permanecer retenido un artículo antes de considerarse vencido."
              >
                <div className="space-y-4">
                  <div>
                    <PanelStaticLabel>
                      Días de retención permitidos
                    </PanelStaticLabel>
                    <div className="relative max-w-48">
                      <Input
                        aria-label="Días de retención permitidos"
                        inputMode="numeric"
                        autoComplete="off"
                        maxLength={3}
                        value={days}
                        disabled={saving}
                        aria-invalid={
                          days !== "" && !daysValid ? true : undefined
                        }
                        onChange={(event) =>
                          setDaysEdit(event.target.value.replace(/\D/g, ""))
                        }
                        className={cn(fieldClass, "pr-14 tabular-nums")}
                      />
                      <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-muted-foreground">
                        días
                      </span>
                    </div>
                    {days !== "" && !daysValid ? (
                      <p className="mt-1.5 text-xs text-destructive">
                        Debe ser un número entero entre {MIN_DAYS} y {MAX_DAYS}.
                      </p>
                    ) : (
                      <p className={cn(hintClass, "mt-1.5")}>
                        Valor guardado:{" "}
                        <span className="font-medium text-foreground">
                          {storedDays} {storedDays === 1 ? "día" : "días"}
                        </span>
                        . Define el vencimiento y los recordatorios que recibe
                        Compras.
                      </p>
                    )}
                  </div>

                  <SaveRow
                    dirty={daysDirty}
                    saving={saving}
                    onDiscard={() => setDaysEdit(null)}
                  />
                </div>
              </PanelSection>
            </form>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                void saveAdvance();
              }}
            >
              <PanelSection
                icon={BellRing}
                title="Anticipación de las alertas de planificación"
                hint="Con cuánta anticipación al vencimiento estimado empiezan a alertar los ítems medidos en horas o ciclos."
              >
                <div className="space-y-4">
                  <div>
                    <PanelStaticLabel>
                      Meses antes del vencimiento
                    </PanelStaticLabel>
                    <div className="relative max-w-48">
                      <Input
                        aria-label="Meses antes del vencimiento"
                        inputMode="numeric"
                        autoComplete="off"
                        maxLength={2}
                        value={advance}
                        disabled={saving}
                        aria-invalid={
                          advance !== "" && !advanceValid ? true : undefined
                        }
                        onChange={(event) =>
                          setAdvanceEdit(event.target.value.replace(/\D/g, ""))
                        }
                        className={cn(fieldClass, "pr-16 tabular-nums")}
                      />
                      <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-muted-foreground">
                        meses
                      </span>
                    </div>
                    {advance !== "" && !advanceValid ? (
                      <p className="mt-1.5 text-xs text-destructive">
                        Debe ser un número entero entre{" "}
                        {MIN_ALERT_ADVANCE_MONTHS} y {MAX_ALERT_ADVANCE_MONTHS}.
                      </p>
                    ) : (
                      <p className={cn(hintClass, "mt-1.5")}>
                        Valor guardado:{" "}
                        <span className="font-medium text-foreground">
                          {storedAdvance}{" "}
                          {storedAdvance === 1 ? "mes" : "meses"}
                        </span>
                        . Un ítem en horas o ciclos alerta cuando su remanente
                        está bajo el umbral y la fecha estimada de vencimiento
                        cae dentro de este plazo (según el uso de los últimos 30
                        días). Los vencidos y los límites en días no dependen de
                        esto.
                      </p>
                    )}
                  </div>

                  <SaveRow
                    dirty={advanceDirty}
                    saving={saving}
                    onDiscard={() => setAdvanceEdit(null)}
                  />
                </div>
              </PanelSection>
            </form>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                void saveTimezone();
              }}
            >
              <PanelSection
                icon={Clock}
                title="Zona horaria"
                hint="Con qué zona se muestran las fechas y horas del sistema."
              >
                <div className="space-y-4">
                  <div>
                    <PanelStaticLabel>Zona de visualización</PanelStaticLabel>
                    <OptionCombobox
                      value={timezone}
                      onChange={setTimezoneEdit}
                      options={timezoneOptions}
                      searchPlaceholder="Buscar zona horaria..."
                      disabled={saving}
                    />
                    <p className={cn(hintClass, "mt-1.5")}>
                      No cambia lo que se guarda —siempre se registra en UTC—,
                      solo cómo se lee.
                    </p>
                  </div>

                  <ZoneClock timezone={timezone} />

                  {storedTimezone === DEFAULT_TIMEZONE && !timezoneDirty && (
                    <p className={hintClass}>
                      Sin una zona propia, las fechas se muestran tal como están
                      guardadas.
                    </p>
                  )}

                  <SaveRow
                    dirty={timezoneDirty}
                    saving={saving}
                    onDiscard={() => setTimezoneEdit(null)}
                  />
                </div>
              </PanelSection>
            </form>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                void saveLibraryAdmins();
              }}
            >
              <PanelSection
                icon={BookOpen}
                title="Administrador de Biblioteca"
                hint="Usuarios con permisos globales sobre toda la biblioteca de esta compañía (aprobar, extender y revocar enlaces, gestionar carpetas y papelera)."
              >
                <div className="space-y-4">
                  <div>
                    <PanelStaticLabel>Usuarios designados</PanelStaticLabel>
                    <div className="relative mb-2">
                      <Search
                        aria-hidden
                        className="pointer-events-none absolute left-2.5 top-1/2 z-10 size-3.5 -translate-y-1/2 text-muted-foreground"
                      />
                      <Input
                        value={adminSearch}
                        onChange={(event) => setAdminSearch(event.target.value)}
                        placeholder="Buscar por nombre, usuario, correo, cargo o departamento"
                        aria-label="Buscar usuarios"
                        disabled={saving || loadingCandidates}
                        className={cn(fieldClass, "pl-8")}
                      />
                    </div>

                    <div className="max-h-56 divide-y divide-border/60 overflow-y-auto overscroll-contain rounded-xl border border-slate-200 dark:border-slate-700/60">
                      {loadingCandidates ? (
                        <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
                          <Loader2 className="size-4 animate-spin" /> Cargando
                          usuarios...
                        </div>
                      ) : visibleAdminCandidates.length === 0 ? (
                        <p className="px-3 py-6 text-center text-sm text-muted-foreground">
                          {adminCandidates.length === 0
                            ? "No hay usuarios disponibles."
                            : "Sin resultados."}
                        </p>
                      ) : (
                        visibleAdminCandidates.map((candidate) => {
                          const subtitle = candidate.isCompanyEmployee
                            ? [
                                candidate.jobTitle,
                                candidate.department,
                                candidate.username
                                  ? `@${candidate.username}`
                                  : null,
                              ]
                                .filter(Boolean)
                                .join(" · ")
                            : [
                                candidate.username
                                  ? `@${candidate.username}`
                                  : null,
                                candidate.email,
                                "Sin empleado en esta compañía",
                              ]
                                .filter(Boolean)
                                .join(" · ");

                          return (
                            <label
                              key={candidate.userId}
                              className="flex cursor-pointer items-center gap-3 px-3 py-2.5 hover:bg-muted/40"
                            >
                              <Checkbox
                                checked={libraryAdmins.includes(
                                  candidate.userId,
                                )}
                                onCheckedChange={() =>
                                  toggleLibraryAdmin(candidate.userId)
                                }
                                disabled={saving}
                              />
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-semibold text-slate-700 dark:text-slate-200">
                                  {candidate.name}
                                </span>
                                {subtitle && (
                                  <span className="block truncate text-xs text-slate-600 dark:text-slate-400">
                                    {subtitle}
                                  </span>
                                )}
                              </span>
                            </label>
                          );
                        })
                      )}
                    </div>

                    <p className={cn(hintClass, "mt-2")}>
                      {libraryAdmins.length === 0
                        ? "Ningún usuario designado: solo SUPERUSER tendrá privilegios globales en la biblioteca."
                        : `${libraryAdmins.length} ${libraryAdmins.length === 1 ? "usuario designado" : "usuarios designados"}. SUPERUSER siempre conserva acceso total.`}
                    </p>
                  </div>

                  <SaveRow
                    dirty={libraryAdminsDirty}
                    saving={saving}
                    onDiscard={() => setLibraryAdminsEdit(null)}
                  />
                </div>
              </PanelSection>
            </form>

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
                        storageStats.active_video_disk !== "local"
                          ? "emerald"
                          : "slate"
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
                          {formatStorageBytes(storageStats.video_bytes)} ·
                          Documentos:{" "}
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
                        {MAX_LIBRARY_MAX_STORAGE_GB} GB. Incluye archivos en
                        papelera hasta su purga.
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
                        Entre {MIN_LIBRARY_MAX_VIDEO_MB} y{" "}
                        {MAX_LIBRARY_MAX_VIDEO_MB} MB por video (MP4, WEBM, MOV
                        o M4V).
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
          </div>
        )}
      </SettingsListPage>
    </ProtectedLayout>
  );
};

export default CompanyParametersPage;
