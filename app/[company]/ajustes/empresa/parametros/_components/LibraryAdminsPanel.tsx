"use client";

import { useMemo, useState } from "react";
import { BookOpen, Loader2, Search } from "lucide-react";

import {
  fieldClass,
  hintClass,
} from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import {
  PanelSection,
  PanelStaticLabel,
} from "@/components/forms/PanelSection";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { useGetEmployeesByCompany } from "@/hooks/ajustes/empleados/useGetEmployees";
import { useGetUsers } from "@/hooks/sistema/usuario/useGetUsers";
import { fullName } from "@/lib/person-name";
import { cn } from "@/lib/utils";
import { SaveRow } from "./SaveRow";

interface LibraryAdminsPanelProps {
  companySlug: string | undefined;
  rawLibraryAdmins: unknown;
  saving: boolean;
  onSave: (userIds: number[]) => Promise<void>;
}

export function LibraryAdminsPanel({
  companySlug,
  rawLibraryAdmins,
  saving,
  onSave,
}: LibraryAdminsPanelProps) {
  const { data: employees = [], isLoading: loadingEmployees } =
    useGetEmployeesByCompany(companySlug);
  const { data: users = [], isLoading: loadingUsers } = useGetUsers();
  const loadingCandidates = loadingEmployees || loadingUsers;

  const [libraryAdminsEdit, setLibraryAdminsEdit] = useState<number[] | null>(
    null,
  );
  const [adminSearch, setAdminSearch] = useState("");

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
      await onSave(libraryAdmins);
      setLibraryAdminsEdit(null);
    } catch {
      // El aviso lo muestra la mutación; la selección se conserva.
    }
  };

  return (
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
                        candidate.username ? `@${candidate.username}` : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")
                    : [
                        candidate.username ? `@${candidate.username}` : null,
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
                        checked={libraryAdmins.includes(candidate.userId)}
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
  );
}
