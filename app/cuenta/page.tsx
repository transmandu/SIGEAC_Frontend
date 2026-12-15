"use client";

import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useActionDialog } from "@/hooks/helpers/use-action-dialog";
import {
  Building2,
  IdCard,
  KeyRound,
  Pencil,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { useTourContext } from "@/components/tour/TourProvider";

import { ContentLayout } from "@/components/layout/ContentLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { ActionTriggerButton } from "@/components/misc/ActionTriggerButton";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/contexts/AuthContext";
import { useMyEmployee } from "@/hooks/sistema/usuario/useMyEmployee";
import { useProfileIdentity } from "@/hooks/sistema/usuario/useProfileIdentity";
import { cuentaSteps } from "@/components/tour/steps/cuenta";

import ProfileCompanies from "./_components/ProfileCompanies";
import ProfileCover from "./_components/ProfileCover";
import { ProfileField, ProfileSection } from "./_components/ProfileSection";
import { fullName } from "@/lib/person-name";
import { cn } from "@/lib/utils";

// Los diálogos sólo existen tras un clic: no entran en el bundle inicial del perfil.
const RequestPasswordResetDialog = dynamic(
  () => import("@/components/dialogs/sistema/RequestPasswordResetDialog"),
  { ssr: false },
);

const UpdateMyEmployeeBasicDataDialog = dynamic(
  () => import("./_components/UpdateMyEmployeeBasicDataDialog"),
  { ssr: false },
);

type Employee = NonNullable<ReturnType<typeof useMyEmployee>["data"]>;

const documentOf = (employee: Employee) =>
  `${employee.dni_type ? `${employee.dni_type}-` : ""}${employee.dni}`.toUpperCase();

/** Entrada escalonada de los bloques, solo en móvil y si el sistema no pide menos movimiento. */
const enter = (index: number) => ({
  className: "motion-safe:max-md:animate-card-in",
  style: { animationDelay: `${index * 70}ms` },
});

const HIGHLIGHT_PARAM = "resaltar";
const HIGHLIGHT_BASIC_DATA = "actualizar-datos-basicos";

const AccountPage = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { loading } = useAuth();
  const { user, selectedCompany, visibleRoles } = useProfileIdentity();
  const { data: employee, isLoading: employeeLoading } = useMyEmployee();
  const { registerTour, unregisterTour } = useTourContext();

  const [resetOpen, setResetOpen] = useActionDialog("cambiar-contrasena");
  const [basicDataOpen, setBasicDataOpen] = useActionDialog(
    "actualizar-datos-basicos",
  );
  const [highlightingBasicData, setHighlightingBasicData] = useState(false);
  const highlightTriggeredRef = useRef(false);
  const basicDataButtonRef = useRef<HTMLButtonElement | null>(null);
  const employeeSectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!user) return;

    registerTour("cuenta", "Mi Cuenta", cuentaSteps, { onlyVisible: true });
    return () => unregisterTour("cuenta");
  }, [registerTour, unregisterTour, user]);

  const employeeName = useMemo(() => {
    if (!employee) return null;

    return fullName(employee);
  }, [employee]);

  const employeeCompany = employee?.employee_company
    ? user?.companies?.find(
        (company) => company.slug === employee.employee_company,
      )
    : undefined;

  const canEditBasicData = Boolean(employee && employeeCompany);
  const wantsBasicDataHighlight =
    searchParams.get(HIGHLIGHT_PARAM) === HIGHLIGHT_BASIC_DATA;

  useEffect(() => {
    if (!wantsBasicDataHighlight) {
      highlightTriggeredRef.current = false;
      return;
    }

    if (loading || !user || employeeLoading || highlightTriggeredRef.current) {
      return;
    }

    const cleanUrl = () => {
      const next = new URLSearchParams(searchParams.toString());
      next.delete(HIGHLIGHT_PARAM);
      const query = next.toString();
      router.replace(query ? `/cuenta?${query}` : "/cuenta", { scroll: false });
    };

    if (!canEditBasicData) {
      cleanUrl();
      return;
    }

    highlightTriggeredRef.current = true;

    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const rafId = window.requestAnimationFrame(() => {
      setHighlightingBasicData(true);
      const target = basicDataButtonRef.current ?? employeeSectionRef.current;
      target?.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "center",
        inline: "nearest",
      });
    });

    const timeoutId = window.setTimeout(
      () => {
        setHighlightingBasicData(false);
        cleanUrl();
        basicDataButtonRef.current?.focus({ preventScroll: true });
      },
      reduceMotion ? 1100 : 2300,
    );

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timeoutId);
    };
  }, [
    canEditBasicData,
    employeeLoading,
    loading,
    router,
    searchParams,
    user,
    wantsBasicDataHighlight,
  ]);

  if (!loading && !user) {
    return (
      <ContentLayout title="Mi Cuenta">
        <div className="flex flex-col gap-6">
          <PageHeader />
          <div className="flex min-h-75 items-center justify-center text-sm text-muted-foreground">
            Sesión finalizada
          </div>
        </div>
      </ContentLayout>
    );
  }

  return (
    <ContentLayout
      title="Mi Cuenta"
      loading={loading || !user || employeeLoading}
      loadingProgress={{
        completed: Number(!loading && Boolean(user)) + Number(!employeeLoading),
        total: 2,
      }}
    >
      {user && (
        <>
          <div className="flex flex-col gap-6" data-tour="cuenta-title">
            <PageHeader />

            <div data-tour="cuenta-user-card" {...enter(0)}>
              <ProfileCover
                user={user}
                roles={visibleRoles}
                jobTitle={employee?.job_title?.name}
                photoUrl={employee?.photo_url_lg ?? employee?.photo_url}
                photoLoading={employeeLoading}
                gender={employee?.gender}
              />
            </div>

            <div data-tour="cuenta-company-info" {...enter(1)}>
              <ProfileSection
                title="Mis empresas"
                icon={Building2}
                hint="Las empresas a las que tiene acceso y su rol en cada una."
                action={
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {user.companies?.length ?? 0}
                  </span>
                }
              >
                <ProfileCompanies
                  companies={user.companies}
                  roles={user.roles ?? []}
                  activeCompanyId={selectedCompany?.id}
                />
              </ProfileSection>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <div data-tour="cuenta-account" {...enter(2)}>
                <ProfileSection
                  title="Cuenta"
                  icon={UserRound}
                  className="h-full"
                >
                  <div className="divide-y">
                    <ProfileField
                      label="Nombre de usuario"
                      value={user.username}
                      mono
                    />
                    <ProfileField
                      label="Correo electrónico"
                      value={user.email}
                    />
                    <ProfileField
                      label="Empresa activa"
                      value={selectedCompany?.name}
                    />
                  </div>
                </ProfileSection>
              </div>

              <div
                ref={employeeSectionRef}
                data-tour="cuenta-employee"
                {...(highlightingBasicData || wantsBasicDataHighlight
                  ? {}
                  : enter(3))}
                className={cn(
                  highlightingBasicData &&
                    "relative z-60 pointer-events-none select-none",
                )}
              >
                <ProfileSection
                  title="Ficha laboral"
                  icon={IdCard}
                  className={cn(
                    "h-full transition-shadow duration-300",
                    highlightingBasicData &&
                      "ring-2 ring-primary/50 shadow-xl",
                  )}
                  action={
                    canEditBasicData ? (
                      <ActionTriggerButton
                        ref={basicDataButtonRef}
                        className={cn(
                          "h-8 px-2.5 text-xs max-sm:h-9 transition-all duration-300",
                          highlightingBasicData &&
                            "ring-2 ring-primary ring-offset-2 ring-offset-background shadow-md motion-safe:animate-pulse",
                        )}
                        onClick={() => setBasicDataOpen(true)}
                      >
                        <Pencil className="mr-1.5 size-3.5" />
                        <span className="max-[400px]:hidden">
                          Actualizar datos básicos
                        </span>
                        <span className="hidden max-[400px]:inline">
                          Actualizar
                        </span>
                      </ActionTriggerButton>
                    ) : undefined
                  }
                >
                  {employee ? (
                    <div className="divide-y">
                      <ProfileField label="Empleado" value={employeeName} />
                      <ProfileField
                        label="Cargo"
                        value={employee.job_title?.name}
                      />
                      <ProfileField
                        label="Departamento"
                        value={employee.department?.name}
                      />
                      <ProfileField
                        label="Documento"
                        value={employee.dni && documentOf(employee)}
                        mono
                      />
                    </div>
                  ) : employeeLoading ? (
                    <div className="space-y-3 py-1">
                      {Array.from({ length: 4 }).map((_, index) => (
                        <Skeleton key={index} className="h-5 w-full" />
                      ))}
                    </div>
                  ) : (
                    <p className="py-8 text-center text-sm text-muted-foreground">
                      {selectedCompany
                        ? "No hay un empleado asociado a su usuario en esta empresa."
                        : "Seleccione una empresa para ver su ficha laboral."}
                    </p>
                  )}
                </ProfileSection>
              </div>
            </div>

            <div data-tour="cuenta-security" {...enter(4)}>
              <ProfileSection title="Seguridad" icon={ShieldCheck}>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                      Contraseña
                    </p>
                    <p className="max-w-md text-[13px] leading-relaxed text-muted-foreground">
                      Por políticas de seguridad, la nueva contraseña la asigna
                      un administrador. Al solicitarla se le notifica para que
                      se la comunique.
                    </p>
                  </div>

                  <ActionTriggerButton
                    className="max-sm:w-full sm:shrink-0"
                    onClick={() => setResetOpen(true)}
                  >
                    <KeyRound className="mr-2 h-4 w-4" />
                    Solicitar cambio
                  </ActionTriggerButton>
                </div>
              </ProfileSection>
            </div>
          </div>

          {highlightingBasicData && (
            <div
              aria-hidden="true"
              className="fixed inset-0 z-50 cursor-wait bg-slate-950/45 backdrop-blur-xs transition-opacity duration-300"
            />
          )}

          {resetOpen && (
            <RequestPasswordResetDialog
              open={resetOpen}
              onOpenChange={setResetOpen}
              email={user.email}
            />
          )}

          {basicDataOpen && employee && canEditBasicData && (
            <UpdateMyEmployeeBasicDataDialog
              open={basicDataOpen}
              onOpenChange={setBasicDataOpen}
              employee={employee}
              companyName={employeeCompany?.name}
            />
          )}
        </>
      )}
    </ContentLayout>
  );
};

export default AccountPage;
