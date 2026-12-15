"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { isAxiosError } from "axios";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  Contact,
  IdCard,
  Loader2,
  Lock,
  Save,
  ShieldAlert,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";

import {
  applyServerFieldErrors,
  invalidFormHandler,
  serverFieldErrors,
} from "@/components/forms/mantenimiento/almacen/_components/form-feedback";
import {
  fieldClass,
  selectTriggerClass,
} from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import { BLOOD_TYPES } from "@/components/forms/general/employeeSchema";
import { PanelFieldLabel, PanelSection } from "@/components/forms/PanelSection";
import { DateField } from "@/components/misc/DateField";
import FormattedInstant from "@/components/misc/FormattedInstant";
import { TagBadge } from "@/components/misc/TagBadge";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PhoneInput } from "@/components/ui/PhoneInput";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/contexts/AuthContext";
import axiosInstance from "@/lib/axios";
import { companyNow, toCalendarPayload } from "@/lib/date";
import { notifyError } from "@/lib/notify-error";
import { phoneSchema, toPhoneValue } from "@/lib/phone";
import { cn } from "@/lib/utils";
import { zodResolver } from "@/lib/zod-resolver";

type LinkStatus = "active" | "used" | "expired" | "revoked" | "not_found";
type SessionMatch = "none" | "self" | "other";

interface PublicLinkInfo {
  status: LinkStatus;
  session_match: SessionMatch;
  expires_at: string | null;
  used_at: string | null;
  company: { name: string; slug: string } | null;
  employee_hint: string | null;
}

interface VerifiedEmployee {
  full_name: string;
  dni_type: string | null;
  dni: string;
  email: string | null;
  blood_type: string | null;
  phone: string | null;
  birth_date: string | null;
  address: string | null;
}

const FIELD_LABELS: Record<string, string> = {
  email: "Correo personal",
  blood_type: "Tipo de sangre",
  phone: "Teléfono",
  birth_date: "Fecha de nacimiento",
  address: "Dirección",
};

const today = () => toCalendarPayload(companyNow()) ?? "";

const buildSchema = (employee: VerifiedEmployee) =>
  z.object({
    birth_date: z
      .string()
      .refine((value) => !employee.birth_date || value.trim() !== "", {
        message: "No puede dejar la fecha de nacimiento vacía.",
      })
      .refine((value) => value === "" || value > "1900-01-01", {
        message: "La fecha de nacimiento no es válida.",
      })
      .refine((value) => value === "" || value <= today(), {
        message: "La fecha de nacimiento no puede ser futura.",
      }),
    blood_type: z
      .string()
      .refine((value) => !employee.blood_type || value.trim() !== "", {
        message: "No puede dejar el tipo de sangre vacío.",
      })
      .refine((value) => value === "" || BLOOD_TYPES.includes(value), {
        message: "Seleccione un tipo de sangre válido.",
      }),
    email: z
      .string()
      .trim()
      .max(255, { message: "No puede superar los 255 caracteres." })
      .refine((value) => !employee.email || value !== "", {
        message: "No puede dejar el correo vacío.",
      })
      .refine((value) => value === "" || z.email().safeParse(value).success, {
        message: "Escriba un correo válido.",
      }),
    phone: phoneSchema({ keep: employee.phone }).refine(
      (value) => !employee.phone || value.trim() !== "",
      {
        message: "No puede dejar el teléfono vacío.",
      },
    ),
    address: z
      .string()
      .trim()
      .max(255, { message: "No puede superar los 255 caracteres." })
      .refine((value) => !employee.address || value !== "", {
        message: "No puede dejar la dirección vacía.",
      }),
  });

type BasicDataValues = z.infer<ReturnType<typeof buildSchema>>;

const toInitialValues = (employee: VerifiedEmployee): BasicDataValues => ({
  birth_date: employee.birth_date ?? "",
  blood_type: employee.blood_type ?? "",
  email: employee.email ?? "",
  phone: toPhoneValue(employee.phone),
  address: employee.address ?? "",
});

const diffBasicData = (
  employee: VerifiedEmployee,
  values: BasicDataValues,
): Partial<BasicDataValues> | null => {
  const original = toInitialValues(employee);
  const payload: Partial<BasicDataValues> = {};
  let changed = false;

  const keys = [
    "birth_date",
    "blood_type",
    "email",
    "phone",
    "address",
  ] as const;

  for (const key of keys) {
    const next = values[key].trim();
    const prev = original[key].trim();

    if (next === "") continue;

    if (
      key === "email"
        ? next.toLowerCase() === prev.toLowerCase()
        : next === prev
    ) {
      continue;
    }

    payload[key] = next;
    changed = true;
  }

  return changed ? payload : null;
};

function StatusCard({
  icon: Icon,
  tone,
  title,
  description,
  extra,
  action,
}: {
  icon: React.ComponentType<{ className?: string }>;
  tone: "slate" | "amber" | "rose" | "emerald";
  title: string;
  description: string;
  extra?: React.ReactNode;
  action?: React.ReactNode;
}) {
  const iconTone = {
    slate:
      "border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700/60 dark:bg-slate-900 dark:text-slate-300",
    amber:
      "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300",
    rose: "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300",
    emerald:
      "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300",
  }[tone];

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col items-center rounded-xl border border-slate-200 bg-white px-6 py-10 text-center shadow-xs dark:border-slate-700/60 dark:bg-slate-900/60">
      <div
        className={cn(
          "mb-4 flex size-12 items-center justify-center rounded-2xl border",
          iconTone,
        )}
      >
        <Icon className="size-6" />
      </div>
      <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
        {title}
      </h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
        {description}
      </p>
      {extra && <div className="mt-4">{extra}</div>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

function PublicBasicDataForm({
  company,
  token,
  dni,
  employee,
  companyName,
  onSuccess,
  onLinkUnavailable,
}: {
  company: string;
  token: string;
  dni: string;
  employee: VerifiedEmployee;
  companyName?: string | null;
  onSuccess: () => void;
  onLinkUnavailable: (status: LinkStatus) => void;
}) {
  const [submitting, setSubmitting] = useState(false);
  const todayIso = today();
  const schema = useMemo(() => buildSchema(employee), [employee]);

  const form = useForm<BasicDataValues>({
    resolver: zodResolver(schema),
    defaultValues: toInitialValues(employee),
  });

  const documentLabel = `${employee.dni_type ? `${employee.dni_type}-` : ""}${employee.dni}`.toUpperCase();

  const onSubmit = async (values: BasicDataValues) => {
    const diff = diffBasicData(employee, values);

    if (!diff) {
      toast.info("No realizó cambios en sus datos.");
      return;
    }

    setSubmitting(true);
    try {
      await axiosInstance.patch(
        `/${company}/public/employee-update/${token}`,
        {
          dni,
          ...diff,
        },
      );
      onSuccess();
    } catch (error) {
      if (isAxiosError(error)) {
        const httpStatus = error.response?.status;
        const bodyStatus = (error.response?.data as { status?: LinkStatus })
          ?.status;

        if (
          (httpStatus === 409 || httpStatus === 410) &&
          bodyStatus &&
          ["used", "expired", "revoked"].includes(bodyStatus)
        ) {
          onLinkUnavailable(bodyStatus);
          return;
        }
      }

      const errors = serverFieldErrors(error);
      if (errors) {
        applyServerFieldErrors(form.setError, errors, FIELD_LABELS);
        return;
      }

      notifyError(error, { action: "actualizar sus datos básicos" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-xs dark:border-slate-700/60 dark:bg-slate-900/60">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700/60 dark:bg-slate-900 dark:text-slate-200">
              <IdCard className="size-5" />
            </div>
            <div>
              <h1 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Actualizar datos básicos
              </h1>
              <p className="text-xs text-muted-foreground">
                <span className="font-medium text-slate-700 dark:text-slate-200">
                  {employee.full_name}
                </span>
                {" · "}
                <span className="font-mono">{documentLabel}</span>
                {companyName ? ` · ${companyName}` : ""}
              </p>
            </div>
          </div>

          <TagBadge tone="emerald" icon={ShieldCheck}>
            Identidad verificada
          </TagBadge>
        </div>
      </div>

      <Form {...form}>
        <form
          onSubmit={(event) => {
            event.stopPropagation();
            void form.handleSubmit(onSubmit, invalidFormHandler(FIELD_LABELS))(
              event,
            );
          }}
          className="space-y-5"
        >
          <PanelSection
            icon={UserRound}
            title="Datos personales"
            hint="Revise y actualice su fecha de nacimiento y tipo de sangre."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="birth_date"
                render={({ field }) => (
                  <FormItem>
                    <PanelFieldLabel preventClick>
                      Fecha de nacimiento
                    </PanelFieldLabel>
                    <FormControl>
                      <DateField
                        ref={field.ref}
                        name={field.name}
                        value={field.value ?? ""}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        max={todayIso}
                        clearable={false}
                        disabled={submitting}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="blood_type"
                render={({ field }) => (
                  <FormItem>
                    <PanelFieldLabel preventClick>
                      Tipo de sangre
                    </PanelFieldLabel>
                    <Select
                      value={field.value || undefined}
                      onValueChange={field.onChange}
                      disabled={submitting}
                    >
                      <FormControl>
                        <SelectTrigger
                          className={cn(selectTriggerClass, "w-full")}
                        >
                          <SelectValue placeholder="Sin indicar" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {BLOOD_TYPES.map((type) => (
                          <SelectItem key={type} value={type}>
                            {type}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </PanelSection>

          <PanelSection
            icon={Contact}
            title="Contacto"
            hint="Correo, teléfono y dirección de contacto."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <PanelFieldLabel>Correo personal</PanelFieldLabel>
                    <FormControl>
                      <Input
                        {...field}
                        type="email"
                        autoComplete="email"
                        maxLength={255}
                        placeholder="Ej: correo@ejemplo.com"
                        disabled={submitting}
                        className={fieldClass}
                        value={field.value ?? ""}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <PanelFieldLabel>Teléfono</PanelFieldLabel>
                    <FormControl>
                      <PhoneInput
                        disabled={submitting}
                        name={field.name}
                        ref={field.ref}
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="address"
                render={({ field }) => (
                  <FormItem className="sm:col-span-2">
                    <PanelFieldLabel>Dirección</PanelFieldLabel>
                    <FormControl>
                      <Input
                        {...field}
                        type="text"
                        autoComplete="street-address"
                        maxLength={255}
                        placeholder="Ej: Av. Principal, Edificio X, Piso Y"
                        disabled={submitting}
                        className={fieldClass}
                        value={field.value ?? ""}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </PanelSection>

          <div className="flex flex-col-reverse items-stretch justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-5 py-3.5 sm:flex-row sm:items-center dark:border-slate-700/60 dark:bg-slate-900/60">
            <p className="text-xs text-muted-foreground">
              Al guardar, este enlace se marcará como utilizado y dejará de estar
              disponible.
            </p>
            <Button
              type="submit"
              disabled={submitting || !form.formState.isDirty}
              className="gap-2 sm:shrink-0"
            >
              {submitting ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Save className="size-4" />
              )}
              Guardar cambios
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}

export default function PublicEmployeeUpdatePage() {
  const params = useParams<{ company: string; token: string }>();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  const company = params?.company ?? "";
  const token = params?.token ?? "";
  const deviceTimeZone = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined;
    } catch {
      return undefined;
    }
  }, []);

  const [infoLoading, setInfoLoading] = useState(true);
  const [info, setInfo] = useState<PublicLinkInfo | null>(null);
  const [dniInput, setDniInput] = useState("");
  const [dniError, setDniError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [verifiedDni, setVerifiedDni] = useState<string | null>(null);
  const [employee, setEmployee] = useState<VerifiedEmployee | null>(null);
  const [completed, setCompleted] = useState(false);

  const fetchPublicInfo = useCallback(async (): Promise<PublicLinkInfo> => {
    if (!company || !token) {
      return {
        status: "not_found",
        session_match: "none",
        expires_at: null,
        used_at: null,
        company: null,
        employee_hint: null,
      };
    }

    try {
      const { data } = await axiosInstance.get<PublicLinkInfo>(
        `/${company}/public/employee-update/${token}`,
      );
      return data;
    } catch (error) {
      if (isAxiosError(error) && error.response?.status === 404) {
        const body = error.response.data as Partial<PublicLinkInfo> | undefined;
        return {
          status: "not_found",
          session_match: "none",
          expires_at: null,
          used_at: null,
          company: body?.company ?? null,
          employee_hint: null,
        };
      }

      notifyError(error, { action: "verificar el enlace" });
      return {
        status: "not_found",
        session_match: "none",
        expires_at: null,
        used_at: null,
        company: null,
        employee_hint: null,
      };
    }
  }, [company, token]);

  const reloadInfo = useCallback(async () => {
    setInfoLoading(true);
    const data = await fetchPublicInfo();
    setInfo(data);
    setInfoLoading(false);
  }, [fetchPublicInfo]);

  useEffect(() => {
    if (authLoading) return;

    let cancelled = false;
    const syncState = () => {
      void fetchPublicInfo().then((data) => {
        if (cancelled) return;
        setInfo(data);
        setInfoLoading(false);
      });
    };

    syncState();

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
  }, [authLoading, fetchPublicInfo]);

  useEffect(() => {
    if (info?.session_match === "self") {
      router.replace("/cuenta?resaltar=actualizar-datos-basicos");
    }
  }, [info?.session_match, router]);

  const handleVerifyDni = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleaned = dniInput.trim();

    if (!cleaned) {
      setDniError("Ingrese su número de cédula.");
      return;
    }

    setVerifying(true);
    setDniError(null);
    try {
      const { data } = await axiosInstance.post<{ employee: VerifiedEmployee }>(
        `/${company}/public/employee-update/${token}/verify`,
        { dni: cleaned },
      );
      setVerifiedDni(cleaned);
      setEmployee(data.employee);
    } catch (error) {
      if (isAxiosError(error)) {
        const httpStatus = error.response?.status;
        const body = error.response?.data as
          | { message?: string; status?: LinkStatus }
          | undefined;

        if (httpStatus === 422) {
          setDniError(
            body?.message ||
              "La cédula ingresada no coincide con el titular de este enlace.",
          );
          return;
        }

        if (
          (httpStatus === 409 || httpStatus === 410) &&
          body?.status &&
          ["used", "expired", "revoked"].includes(body.status)
        ) {
          setInfo((prev) =>
            prev ? { ...prev, status: body.status as LinkStatus } : prev,
          );
          return;
        }

        if (httpStatus === 403) {
          void reloadInfo();
          return;
        }
      }

      notifyError(error, { action: "verificar su identidad" });
    } finally {
      setVerifying(false);
    }
  };

  if (authLoading || infoLoading || !info) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-4 py-10">
        <div className="flex flex-col items-center gap-3 text-center">
          <Loader2 className="size-7 animate-spin text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            Verificando enlace de actualización...
          </p>
        </div>
      </div>
    );
  }

  if (info.session_match === "self") {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-4 py-10">
        <div className="flex flex-col items-center gap-3 text-center">
          <Loader2 className="size-7 animate-spin text-primary" />
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
            Redirigiendo a Mi Cuenta...
          </p>
          <p className="max-w-sm text-xs text-muted-foreground">
            Ya tiene una sesión activa en SIGEAC. Puede actualizar sus datos
            directamente desde su ficha laboral.
          </p>
        </div>
      </div>
    );
  }

  if (info.session_match === "other" || Boolean(user)) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-4 py-10">
        <StatusCard
          icon={ShieldAlert}
          tone="rose"
          title="Acceso bloqueado"
          description="No puede modificar los datos personales de otro empleado mientras mantiene una sesión iniciada en SIGEAC. Si este enlace corresponde a otra persona, cierre su sesión actual o ábralo en una ventana privada."
          action={
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/cuenta")}
            >
              Ir a Mi Cuenta
            </Button>
          }
        />
      </div>
    );
  }

  if (completed) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-4 py-10">
        <StatusCard
          icon={CheckCircle2}
          tone="emerald"
          title="Datos actualizados correctamente"
          description="Sus datos básicos fueron guardados y Recursos Humanos ha sido notificado. Este enlace era de un solo uso y ya fue desactivado."
        />
      </div>
    );
  }

  if (info.status === "used") {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-4 py-10">
        <StatusCard
          icon={CheckCircle2}
          tone="slate"
          title="Este enlace ya fue utilizado"
          description="Los enlaces de actualización son de un solo uso. Si necesita realizar un nuevo cambio, solicite otro enlace a Recursos Humanos."
          extra={
            info.used_at ? (
              <p className="text-xs text-muted-foreground">
                Utilizado el{" "}
                <FormattedInstant
                  value={info.used_at}
                  format="dateTime"
                  timeZone={deviceTimeZone}
                />
              </p>
            ) : null
          }
        />
      </div>
    );
  }

  if (info.status === "expired") {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-4 py-10">
        <StatusCard
          icon={Clock}
          tone="amber"
          title="Este enlace ha expirado"
          description="El tiempo de vigencia de este enlace venció. Solicite un nuevo enlace a Recursos Humanos para actualizar sus datos."
        />
      </div>
    );
  }

  if (info.status === "revoked") {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-4 py-10">
        <StatusCard
          icon={ShieldAlert}
          tone="rose"
          title="Este enlace fue revocado"
          description="Este enlace ya no es válido. Si aún necesita actualizar sus datos, solicite uno nuevo a Recursos Humanos."
        />
      </div>
    );
  }

  if (info.status !== "active") {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-4 py-10">
        <StatusCard
          icon={ShieldAlert}
          tone="slate"
          title="Enlace no válido"
          description="No encontramos un enlace de actualización activo con esta dirección. Verifique que el enlace esté completo o solicite uno nuevo a Recursos Humanos."
        />
      </div>
    );
  }

  if (employee && verifiedDni) {
    return (
      <div className="px-4 py-8 sm:px-6 lg:py-10">
        <PublicBasicDataForm
          company={company}
          token={token}
          dni={verifiedDni}
          employee={employee}
          companyName={info.company?.name}
          onSuccess={() => setCompleted(true)}
          onLinkUnavailable={(status) =>
            setInfo((prev) => (prev ? { ...prev, status } : prev))
          }
        />
      </div>
    );
  }

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-700/60 dark:bg-slate-900/60">
        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700/60 dark:bg-slate-900 dark:text-slate-200">
            <Lock className="size-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Verificar identidad
            </h1>
            {info.company?.name && (
              <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                <Building2 className="size-3.5 shrink-0" />
                <span className="truncate">{info.company.name}</span>
              </p>
            )}
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
          {info.employee_hint ? (
            <>
              Hola,{" "}
              <span className="font-medium text-slate-900 dark:text-slate-100">
                {info.employee_hint}
              </span>
              . Para proteger sus datos personales, ingrese su número de cédula
              antes de continuar.
            </>
          ) : (
            "Para proteger sus datos personales, ingrese su número de cédula antes de continuar."
          )}
        </p>

        <form onSubmit={handleVerifyDni} className="mt-5 space-y-4">
          <div className="space-y-1.5">
            <Label
              htmlFor="public-dni-input"
              className="text-xs font-medium text-slate-700 dark:text-slate-200"
            >
              Número de cédula
            </Label>
            <Input
              id="public-dni-input"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              autoFocus
              maxLength={20}
              placeholder="Ej: 12345678"
              value={dniInput}
              onChange={(event) => {
                setDniInput(event.target.value.replace(/\D+/g, ""));
                if (dniError) setDniError(null);
              }}
              disabled={verifying}
              className={cn(fieldClass, "font-mono")}
            />
            {dniError && (
              <p className="text-xs font-medium text-destructive">{dniError}</p>
            )}
          </div>

          <Button
            type="submit"
            disabled={verifying || !dniInput.trim()}
            className="w-full gap-2"
          >
            {verifying ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <ArrowRight className="size-4" />
            )}
            Continuar
          </Button>
        </form>

        <div className="mt-5 rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2.5 text-xs text-muted-foreground dark:border-slate-700/60 dark:bg-slate-900/60">
          <p>Este enlace es personal y de un solo uso.</p>
          {info.expires_at && (
            <p className="mt-1">
              Vence el{" "}
              <FormattedInstant
                value={info.expires_at}
                format="dateTime"
                timeZone={deviceTimeZone}
              />
              .
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
