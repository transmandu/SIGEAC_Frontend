"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { useForm, useWatch, type Control } from "react-hook-form";
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Camera,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Inbox,
  Mail,
  Phone,
  Search,
  UserPlus,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import { useLinkEmployeeUser } from "@/actions/ajustes/empleados/actions";
import {
  useAddModulesToUser,
  useCreateUser,
} from "@/actions/sistema/usuarios/actions";
import { ConfirmActionDialog } from "@/components/dialogs/shared/ConfirmActionDialog";
import {
  FormDialogContent,
  FormDialogFooter,
} from "@/components/dialogs/shared/FormDialogContent";
import { EmployeeAccessPanel } from "@/components/forms/general/EmployeeAccessPanel";
import { EmployeeFormFields } from "@/components/forms/general/EmployeeFormFields";
import { EmployeePhotoField } from "@/components/forms/general/EmployeePhotoField";
import {
  AssignmentFields,
  LifecycleDateField,
} from "@/components/forms/general/employee-lifecycle/LifecycleFields";
import { lifecycleToday } from "@/components/forms/general/employee-lifecycle/lifecycleSchema";
import {
  buildCreateEmployeeSchema,
  DNI_TYPES,
  EMPLOYEE_FIELD_LABELS,
  RIF_TYPES,
  type CreateEmployeeFormValues,
  type EmployeeFormValues,
} from "@/components/forms/general/employeeSchema";
import {
  applyServerFieldErrors,
  invalidFormHandler,
  serverFieldErrors,
} from "@/components/forms/mantenimiento/almacen/_components/form-feedback";
import {
  fieldClass,
  selectTriggerClass,
  textareaClass,
} from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import {
  PanelSection,
  PanelStaticLabel,
} from "@/components/forms/PanelSection";
import { DialogButton } from "@/components/misc/DialogButton";
import { EmptyState } from "@/components/misc/EmptyState";
import FormattedInstant from "@/components/misc/FormattedInstant";
import { TagBadge, type TagTone } from "@/components/misc/TagBadge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Form, FormField, FormItem, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useAssignmentOptions } from "@/hooks/ajustes/empleados/useAssignmentOptions";
import { useGetEmployeesByCompany } from "@/hooks/ajustes/empleados/useGetEmployees";
import { useGetInactiveEmployeesByCompany } from "@/hooks/ajustes/empleados/useGetInactiveEmployees";
import { useIsSuperuser } from "@/hooks/helpers/useIsSuperuser";
import {
  useApproveEmployeeOnboardingRequest,
  useGetEmployeeOnboardingRequests,
  useRejectEmployeeOnboardingRequest,
  type EmployeeOnboardingRequestRecord,
  type OnboardingRequestStatus,
} from "@/hooks/recursos_humanos/useEmployeeOnboarding";
import { initialsOf } from "@/lib/person-name";
import { formatPhone, toPhoneValue } from "@/lib/phone";
import { cn } from "@/lib/utils";
import { zodResolver } from "@/lib/zod-resolver";

const STATUS_META: Record<
  OnboardingRequestStatus,
  { label: string; tone: TagTone }
> = {
  PENDING: { label: "Pendiente", tone: "amber" },
  APPROVED: { label: "Aprobada", tone: "emerald" },
  REJECTED: { label: "Rechazada", tone: "rose" },
};

type StatusFilter = "ALL" | OnboardingRequestStatus;

const STEP1_FIELDS: (keyof CreateEmployeeFormValues)[] = [
  "first_name",
  "middle_name",
  "last_name",
  "second_last_name",
  "dni_type",
  "dni",
  "gender",
  "blood_type",
  "marital_status",
  "rif_type",
  "rif",
  "education_level",
  "birth_date",
  "email",
  "phone",
  "address",
  "country",
  "state",
  "city",
  "municipality",
  "parish",
  "personal_references",
];

const optional = (value: string) => value.trim() || undefined;

const resolveCreatedUserId = (response: unknown): string | undefined => {
  const r = response as {
    data?: { user?: { id?: string | number }; id?: string | number };
    user?: { id?: string | number };
    id?: string | number;
  };
  const id = r?.data?.user?.id ?? r?.user?.id ?? r?.data?.id ?? r?.id;

  return id !== undefined && id !== null ? String(id) : undefined;
};

const formatDocument = (dniType?: string | null, dni?: string | null) =>
  `${dniType ? `${dniType}-` : ""}${dni ?? ""}`.toUpperCase();

function OnboardingApprovalFlow({
  company,
  request,
  onBack,
  onCompleted,
}: {
  company: string;
  request: EmployeeOnboardingRequestRecord;
  onBack: () => void;
  onCompleted: () => void;
}) {
  const [step, setStep] = useState<1 | 2>(1);
  const isSuperuser = useIsSuperuser();
  const assignmentOptions = useAssignmentOptions(company);
  const { data: activeEmployees } = useGetEmployeesByCompany(company);
  const { data: inactiveEmployees } = useGetInactiveEmployeesByCompany(company);

  const approveRequest = useApproveEmployeeOnboardingRequest();
  const linkUser = useLinkEmployeeUser();
  const { createUser } = useCreateUser();
  const { addModules } = useAddModulesToUser();

  const schema = useMemo(
    () =>
      buildCreateEmployeeSchema({
        employees: [...(activeEmployees ?? []), ...(inactiveEmployees ?? [])],
      }),
    [activeEmployees, inactiveEmployees],
  );

  const form = useForm<CreateEmployeeFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      first_name: request.first_name ?? "",
      middle_name: request.middle_name ?? "",
      last_name: request.last_name ?? "",
      second_last_name: request.second_last_name ?? "",
      dni_type: (DNI_TYPES as readonly string[]).includes(request.dni_type)
        ? (request.dni_type as (typeof DNI_TYPES)[number])
        : "V",
      dni: request.dni ?? "",
      gender: request.gender,
      blood_type: request.blood_type ?? "",
      marital_status: request.marital_status ?? "",
      rif_type:
        request.rif_type &&
        (RIF_TYPES as readonly string[]).includes(request.rif_type)
          ? request.rif_type
          : "V",
      rif: request.rif ?? "",
      education_level: request.education_level ?? "",
      birth_date: request.birth_date ?? "",
      email: request.email ?? "",
      phone: toPhoneValue(request.phone),
      address: request.address ?? "",
      country: request.country ?? "",
      state: request.state ?? "",
      city: request.city ?? "",
      municipality: request.municipality ?? "",
      parish: request.parish ?? "",
      personal_references: (request.personal_references ?? []).map((ref) => ({
        first_name: ref.first_name ?? "",
        last_name: ref.last_name ?? "",
        relationship: ref.relationship ?? "",
        phone: toPhoneValue(ref.phone),
        years_known:
          ref.years_known !== null && ref.years_known !== undefined
            ? String(ref.years_known)
            : "",
        address: ref.address ?? "",
        parish: ref.parish ?? "",
        municipality: ref.municipality ?? "",
        city: ref.city ?? "",
        state: ref.state ?? "",
        country: ref.country ?? "",
      })),
      start_date: "",
      job_title_id: "",
      department_id: "",
      location_id: "",
      user_id: "",
      remove_photo: false,
      access: "none",
      new_user: {
        username: "",
        password: "",
        email: request.email ?? "",
        company_id: "",
        location_ids: [],
        role_ids: [],
        module_ids: [],
      },
    },
  });

  const firstName = useWatch({ control: form.control, name: "first_name" });
  const lastName = useWatch({ control: form.control, name: "last_name" });
  const removePhoto = useWatch({ control: form.control, name: "remove_photo" });

  const busy =
    approveRequest.isPending ||
    createUser.isPending ||
    addModules.isPending ||
    linkUser.isPending;

  const handleNextStep = async () => {
    const valid = await form.trigger(STEP1_FIELDS);
    if (!valid) {
      toast.error("Revise los datos personales antes de continuar.");
      return;
    }
    form.clearErrors([
      "job_title_id",
      "department_id",
      "location_id",
      "start_date",
      "user_id",
      "new_user",
    ]);
    setStep(2);
  };

  const onSubmit = async (values: CreateEmployeeFormValues) => {
    let employeeId: number;

    try {
      const response = await approveRequest.mutateAsync({
        company,
        requestId: request.id,
        first_name: values.first_name,
        middle_name: optional(values.middle_name),
        last_name: values.last_name,
        second_last_name: optional(values.second_last_name),
        dni: values.dni,
        dni_type: values.dni_type,
        blood_type: optional(values.blood_type),
        gender: values.gender,
        marital_status: optional(values.marital_status),
        rif_type: optional(values.rif) ? values.rif_type || "V" : undefined,
        rif: optional(values.rif),
        education_level: optional(values.education_level),
        birth_date: optional(values.birth_date),
        email: optional(values.email),
        phone: optional(values.phone),
        address: optional(values.address),
        country: optional(values.country),
        state: optional(values.state),
        city: optional(values.city),
        municipality: optional(values.municipality),
        parish: optional(values.parish),
        personal_references:
          values.personal_references.length > 0
            ? values.personal_references.map((ref) => ({
                first_name: ref.first_name.trim(),
                last_name: ref.last_name.trim(),
                relationship: optional(ref.relationship) ?? null,
                phone: ref.phone.trim(),
                years_known: optional(ref.years_known)
                  ? Number(ref.years_known.trim())
                  : null,
                address: optional(ref.address) ?? null,
                parish: optional(ref.parish) ?? null,
                municipality: optional(ref.municipality) ?? null,
                city: optional(ref.city) ?? null,
                state: optional(ref.state) ?? null,
                country: optional(ref.country) ?? null,
              }))
            : undefined,
        start_date: optional(values.start_date),
        job_title_id: values.job_title_id,
        department_id: values.department_id,
        location_id: values.location_id,
        user_id: values.access === "existing" ? values.user_id : undefined,
        profile_photo: values.profile_photo,
      });
      employeeId = Number(response.employee.id);
    } catch (error) {
      const errors = serverFieldErrors(error);
      if (errors) {
        applyServerFieldErrors(form.setError, errors, EMPLOYEE_FIELD_LABELS);
        const hasStep1Error = Object.keys(errors).some((field) =>
          STEP1_FIELDS.includes(field as keyof CreateEmployeeFormValues),
        );
        if (hasStep1Error) {
          setStep(1);
        }
      }
      return;
    }

    if (values.access === "new") {
      const { new_user: user } = values;

      try {
        const created = await createUser.mutateAsync({
          isActive: true,
          first_name: values.first_name,
          last_name: values.last_name,
          username: user.username,
          password: user.password,
          email: user.email,
          roles: user.role_ids.map(Number),
          companies_locations: [
            {
              companyID: Number(user.company_id),
              locationID: user.location_ids,
            },
          ],
        } as never);

        const userId = resolveCreatedUserId(created);
        if (!userId) throw new Error("La API no devolvió el usuario creado.");

        if (user.module_ids.length > 0) {
          await addModules.mutateAsync({
            userId,
            companyId: Number(user.company_id),
            moduleIds: user.module_ids,
          });
        }

        await linkUser.mutateAsync({ company, id: employeeId, userId });
      } catch {
        toast.warning("El empleado se registró, pero sin usuario", {
          description:
            "No se pudo crear o vincular la cuenta. Puede hacerlo después editando al empleado.",
        });
      }
    }

    onCompleted();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-muted/30 px-4 py-2.5 dark:border-slate-700/60">
        <div className="flex items-center gap-3 text-xs font-medium">
          <button
            type="button"
            disabled={busy}
            onClick={() => setStep(1)}
            className={cn(
              "flex items-center gap-2 transition-colors",
              step === 1
                ? "text-primary"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-100",
            )}
          >
            <span
              className={cn(
                "grid size-5 place-items-center rounded-full text-xs font-semibold",
                step === 1
                  ? "bg-primary text-primary-foreground"
                  : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
              )}
            >
              {step === 2 ? <Check className="size-3" /> : "1"}
            </span>
            <span>Datos personales</span>
          </button>

          <ChevronRight className="size-3.5 text-muted-foreground" />

          <span
            className={cn(
              "flex items-center gap-2",
              step === 2 ? "text-primary" : "text-muted-foreground",
            )}
          >
            <span
              className={cn(
                "grid size-5 place-items-center rounded-full text-xs font-semibold",
                step === 2
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground",
              )}
            >
              2
            </span>
            <span>Laboral y acceso</span>
          </span>
        </div>

        <span className="hidden text-xs text-muted-foreground sm:inline">
          Paso {step} de 2
        </span>
      </div>

      <Form {...form}>
        <form
          onSubmit={(event) => {
            event.stopPropagation();
            if (step !== 2) {
              event.preventDefault();
              return;
            }
            void form.handleSubmit(
              onSubmit,
              invalidFormHandler(EMPLOYEE_FIELD_LABELS),
            )(event);
          }}
          className="space-y-4"
        >
          {step === 1 ? (
            <EmployeeFormFields
              control={form.control as unknown as Control<EmployeeFormValues>}
              disabled={busy}
              hidePhoto
            />
          ) : (
            <div className="space-y-4">
              <PanelSection
                icon={Camera}
                title="Foto de perfil"
                hint="Opcional. Puede agregar la fotografía del empleado ahora o más adelante."
              >
                <FormField
                  control={form.control}
                  name="profile_photo"
                  render={({ field }) => (
                    <FormItem className="flex justify-center">
                      <EmployeePhotoField
                        file={field.value}
                        onFileChange={field.onChange}
                        removed={removePhoto}
                        onRemovedChange={(removed) =>
                          form.setValue("remove_photo", removed, {
                            shouldDirty: true,
                          })
                        }
                        initials={initialsOf({
                          first_name: firstName,
                          last_name: lastName,
                        })}
                        disabled={busy}
                      />
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </PanelSection>

              <PanelSection
                icon={Briefcase}
                title="Trabajo"
                hint="Dónde y en qué cargo ingresa a la empresa. Es su primera asignación laboral."
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <AssignmentFields
                    control={form.control}
                    disabled={busy}
                    jobTitles={assignmentOptions.jobTitles}
                    departments={assignmentOptions.departments}
                    locations={assignmentOptions.locations}
                    loading={assignmentOptions.loading}
                  />
                  <LifecycleDateField
                    control={form.control}
                    name="start_date"
                    label="Fecha de ingreso"
                    hint="Si se deja vacía, será hoy."
                    max={lifecycleToday()}
                    disabled={busy}
                  />
                </div>
              </PanelSection>

              {isSuperuser && (
                <EmployeeAccessPanel control={form.control} disabled={busy} />
              )}
            </div>
          )}

          <FormDialogFooter className="-mx-4 -mb-5 mt-4 sm:-mx-6">
            {step === 1 ? (
              <>
                <DialogButton
                  key="step-1-back"
                  type="button"
                  tone="secondary"
                  icon={<ArrowLeft />}
                  disabled={busy}
                  onClick={onBack}
                >
                  Volver
                </DialogButton>
                <DialogButton
                  key="step-1-next"
                  type="button"
                  tone="primary"
                  icon={<ArrowRight />}
                  disabled={busy}
                  onClick={() => void handleNextStep()}
                >
                  Continuar
                </DialogButton>
              </>
            ) : (
              <>
                <DialogButton
                  key="step-2-back"
                  type="button"
                  tone="secondary"
                  icon={<ArrowLeft />}
                  disabled={busy}
                  onClick={() => setStep(1)}
                >
                  Atrás
                </DialogButton>
                <DialogButton
                  key="step-2-submit"
                  type="submit"
                  tone="primary"
                  icon={<CheckCircle2 />}
                  busy={busy}
                >
                  Aprobar y crear empleado
                </DialogButton>
              </>
            )}
          </FormDialogFooter>
        </form>
      </Form>
    </div>
  );
}

function EmployeeOnboardingRequestsBody({
  company,
  reviewing,
  setReviewing,
}: {
  company: string;
  reviewing: EmployeeOnboardingRequestRecord | null;
  setReviewing: (record: EmployeeOnboardingRequestRecord | null) => void;
}) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("PENDING");
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const [page, setPage] = useState(1);

  const [rejecting, setRejecting] =
    useState<EmployeeOnboardingRequestRecord | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");

  const rejectRequest = useRejectEmployeeOnboardingRequest();

  const params = useMemo(
    () => ({
      status: statusFilter === "ALL" ? undefined : statusFilter,
      search: deferredSearch.trim() || undefined,
      page,
      per_page: 12,
    }),
    [statusFilter, deferredSearch, page],
  );

  const {
    data: response,
    isLoading,
    isError,
    refetch,
  } = useGetEmployeeOnboardingRequests(company, params, true);

  const counts = response?.counts;
  const items = response?.data ?? [];
  const meta = response?.meta;

  if (reviewing) {
    return (
      <OnboardingApprovalFlow
        key={reviewing.id}
        company={company}
        request={reviewing}
        onBack={() => setReviewing(null)}
        onCompleted={() => setReviewing(null)}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 z-10 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Buscar por nombre, cédula o correo..."
            className={cn(
              fieldClass,
              "h-9 pl-8 text-xs max-sm:h-10 max-sm:text-base",
            )}
          />
        </div>

        <Select
          value={statusFilter}
          onValueChange={(value) => {
            setStatusFilter(value as StatusFilter);
            setPage(1);
          }}
        >
          <SelectTrigger
            className={cn(
              selectTriggerClass,
              "h-9 w-full text-xs sm:w-44 max-sm:h-10 max-sm:text-base",
            )}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="PENDING">
              Pendientes{counts ? ` (${counts.pending})` : ""}
            </SelectItem>
            <SelectItem value="APPROVED">
              Aprobadas{counts ? ` (${counts.approved})` : ""}
            </SelectItem>
            <SelectItem value="REJECTED">
              Rechazadas{counts ? ` (${counts.rejected})` : ""}
            </SelectItem>
            <SelectItem value="ALL">
              Todas{counts ? ` (${counts.all})` : ""}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      <PanelSection
        icon={UserPlus}
        title="Solicitudes recibidas"
        hint="Revise los datos enviados por nuevos ingresos para aprobarlos y completar su ficha laboral, o rechazarlos."
        flush
      >
        {isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full rounded-lg" />
            ))}
          </div>
        ) : isError ? (
          <div className="p-4">
            <EmptyState
              tone="error"
              icon={UserPlus}
              title="No se pudieron cargar las solicitudes"
              action={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 gap-2"
                  onClick={() => refetch()}
                >
                  Reintentar
                </Button>
              }
            />
          </div>
        ) : items.length === 0 ? (
          <div className="p-4">
            <EmptyState
              icon={Inbox}
              title="Sin solicitudes para mostrar"
              description={
                deferredSearch.trim() || statusFilter !== "ALL"
                  ? "No hay solicitudes que coincidan con el filtro aplicado."
                  : "Aún no se han recibido solicitudes de registro desde el enlace público."
              }
            />
          </div>
        ) : (
          <>
            <ul className="max-h-96 divide-y divide-border/60 overflow-y-auto">
              {items.map((item) => {
                const badge = STATUS_META[item.status];
                const doc = formatDocument(item.dni_type, item.dni);

                return (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                          {item.full_name}
                        </span>
                        <span className="font-mono text-xs text-muted-foreground">
                          {doc}
                        </span>
                        <TagBadge tone={badge.tone}>{badge.label}</TagBadge>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                        {item.email && (
                          <span className="inline-flex items-center gap-1 wrap-anywhere">
                            <Mail className="size-3 shrink-0" />
                            {item.email}
                          </span>
                        )}
                        {item.phone && (
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Phone className="size-3 shrink-0" />
                            {formatPhone(item.phone)}
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-muted-foreground tabular-nums">
                        Enviada:{" "}
                        <FormattedInstant
                          value={item.created_at}
                          format="dateTime"
                        />
                        {item.reviewed_by && item.reviewed_at && (
                          <>
                            {" "}
                            · Revisada por @{item.reviewed_by} el{" "}
                            <FormattedInstant
                              value={item.reviewed_at}
                              format="dateTime"
                            />
                          </>
                        )}
                      </p>

                      {item.status === "REJECTED" && item.rejection_reason && (
                        <p className="text-xs text-rose-700 dark:text-rose-300">
                          Motivo: {item.rejection_reason}
                        </p>
                      )}
                    </div>

                    {item.status === "PENDING" && (
                      <div className="flex shrink-0 flex-col gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-7 w-full justify-center gap-1.5 border-primary/30 bg-primary/5 px-2.5 text-xs font-medium text-primary hover:bg-primary/10 hover:text-primary"
                          onClick={() => setReviewing(item)}
                        >
                          <CheckCircle2 className="size-3.5" />
                          Revisar
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-7 w-full justify-center gap-1.5 border-rose-500/30 bg-rose-500/5 px-2.5 text-xs font-medium text-rose-600 hover:bg-rose-500/10 hover:text-rose-700 dark:border-rose-400/30 dark:text-rose-400 dark:hover:text-rose-300"
                          onClick={() => {
                            setRejectionReason("");
                            setRejecting(item);
                          }}
                        >
                          <XCircle className="size-3.5" />
                          Rechazar
                        </Button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>

            {meta && meta.last_page > 1 && (
              <div className="flex items-center justify-between border-t border-border/60 px-4 py-2.5 text-xs text-muted-foreground">
                <span className="tabular-nums">
                  Página {meta.current_page} de {meta.last_page}
                </span>
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 px-2 text-xs"
                    disabled={meta.current_page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft className="mr-1 size-3.5" />
                    Anterior
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 px-2 text-xs"
                    disabled={meta.current_page >= meta.last_page}
                    onClick={() =>
                      setPage((p) => Math.min(meta.last_page, p + 1))
                    }
                  >
                    Siguiente
                    <ChevronRight className="ml-1 size-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </PanelSection>

      <ConfirmActionDialog
        open={Boolean(rejecting)}
        onOpenChange={(open) => {
          if (!open) setRejecting(null);
        }}
        icon={XCircle}
        tone="amber"
        title="¿Rechazar solicitud de registro?"
        entityName={
          rejecting
            ? `${rejecting.full_name} (${formatDocument(rejecting.dni_type, rejecting.dni)})`
            : undefined
        }
        confirmLabel="Rechazar solicitud"
        isPending={rejectRequest.isPending}
        extra={
          <div className="space-y-1.5 text-left">
            <PanelStaticLabel>Motivo del rechazo (opcional)</PanelStaticLabel>
            <Textarea
              value={rejectionReason}
              onChange={(event) => setRejectionReason(event.target.value)}
              maxLength={500}
              rows={3}
              placeholder="Ej: Datos incompletos o duplicados..."
              className={textareaClass}
            />
          </div>
        }
        onConfirm={async () => {
          if (!rejecting) return;
          await rejectRequest.mutateAsync({
            company,
            requestId: rejecting.id,
            rejectionReason,
          });
          setRejecting(null);
        }}
      >
        La solicitud quedará marcada como rechazada y no se creará ningún
        empleado.
      </ConfirmActionDialog>
    </div>
  );
}

export function EmployeeOnboardingRequestsDialog({
  company,
  open,
  onOpenChange,
}: {
  company: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [reviewing, setReviewing] =
    useState<EmployeeOnboardingRequestRecord | null>(null);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setReviewing(null);
    }
    onOpenChange(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <FormDialogContent
        icon={UserPlus}
        title="Solicitudes de registro"
        description="Revise y apruebe las fichas enviadas por nuevos ingresos desde el enlace público."
        className="sm:max-w-3xl"
        lockOutside={Boolean(reviewing)}
      >
        <EmployeeOnboardingRequestsBody
          company={company}
          reviewing={reviewing}
          setReviewing={setReviewing}
        />
      </FormDialogContent>
    </Dialog>
  );
}
