"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useForm, type Control } from "react-hook-form";
import { isAxiosError } from "axios";
import {
  Building2,
  CheckCircle2,
  Loader2,
  Send,
  ShieldAlert,
  UserPlus,
} from "lucide-react";

import { EmployeeFormFields } from "@/components/forms/general/EmployeeFormFields";
import {
  buildEmployeeSchema,
  EMPLOYEE_FIELD_LABELS,
  type EmployeeFormValues,
} from "@/components/forms/general/employeeSchema";
import {
  applyServerFieldErrors,
  invalidFormHandler,
  serverFieldErrors,
} from "@/components/forms/mantenimiento/almacen/_components/form-feedback";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { useAuth } from "@/contexts/AuthContext";
import axiosInstance from "@/lib/axios";
import { notifyError } from "@/lib/notify-error";
import { cn } from "@/lib/utils";
import { zodResolver } from "@/lib/zod-resolver";

type OnboardingLinkStatus =
  "active" | "disabled" | "already_submitted" | "not_found";
type SessionAction = "none" | "open_create_form" | "redirect_dashboard";

interface PublicOnboardingInfo {
  status: OnboardingLinkStatus;
  session_action: SessionAction;
  redirect_path?: string;
  link_updated_at?: string | null;
  company: { name: string; slug: string } | null;
}

const DEVICE_LOCK_TTL_MS = 24 * 60 * 60 * 1000;

const submissionStorageKey = (company: string, token: string) =>
  `sigeac:onboarding-submitted:${company}:${token}`;

const readDeviceSubmissionLock = (
  company: string,
  token: string,
  linkUpdatedAt?: string | null,
): boolean => {
  if (typeof window === "undefined" || !company || !token) return false;
  try {
    const raw = window.localStorage.getItem(
      submissionStorageKey(company, token),
    );
    if (!raw) return false;
    const parsed = JSON.parse(raw) as {
      submittedAt?: number;
      linkUpdatedAt?: string | null;
    };
    if (
      !parsed.submittedAt ||
      Date.now() - parsed.submittedAt > DEVICE_LOCK_TTL_MS
    ) {
      window.localStorage.removeItem(submissionStorageKey(company, token));
      return false;
    }
    if (
      linkUpdatedAt &&
      parsed.linkUpdatedAt &&
      parsed.linkUpdatedAt !== linkUpdatedAt
    ) {
      window.localStorage.removeItem(submissionStorageKey(company, token));
      return false;
    }
    return true;
  } catch {
    return false;
  }
};

const writeDeviceSubmissionLock = (
  company: string,
  token: string,
  linkUpdatedAt?: string | null,
) => {
  if (typeof window === "undefined" || !company || !token) return;
  try {
    window.localStorage.setItem(
      submissionStorageKey(company, token),
      JSON.stringify({
        submittedAt: Date.now(),
        linkUpdatedAt: linkUpdatedAt ?? null,
      }),
    );
  } catch {
    // Modo privado o almacenamiento lleno: el backend mantiene la guardia por IP.
  }
};

function StatusCard({
  icon: Icon,
  tone,
  title,
  description,
}: {
  icon: React.ComponentType<{ className?: string }>;
  tone: "slate" | "amber" | "rose" | "emerald";
  title: string;
  description: string;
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
    </div>
  );
}

const optional = (value: string) => value.trim() || undefined;

function PublicOnboardingForm({
  company,
  token,
  companyName,
  onSuccess,
  onDisabled,
}: {
  company: string;
  token: string;
  companyName?: string | null;
  onSuccess: () => void;
  onDisabled: () => void;
}) {
  const [submitting, setSubmitting] = useState(false);
  const schema = useMemo(() => buildEmployeeSchema(), []);

  const form = useForm<EmployeeFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      first_name: "",
      middle_name: "",
      last_name: "",
      second_last_name: "",
      dni_type: "V",
      dni: "",
      blood_type: "",
      marital_status: "",
      rif_type: "V",
      rif: "",
      education_level: "",
      birth_date: "",
      email: "",
      phone: "",
      address: "",
      country: "",
      state: "",
      city: "",
      municipality: "",
      parish: "",
      personal_references: [],
      user_id: "",
      remove_photo: false,
    },
  });

  const onSubmit = async (values: EmployeeFormValues) => {
    setSubmitting(true);
    try {
      await axiosInstance.post(
        `/${company}/public/employee-onboarding/${token}`,
        {
          first_name: values.first_name.trim(),
          middle_name: optional(values.middle_name),
          last_name: values.last_name.trim(),
          second_last_name: optional(values.second_last_name),
          dni_type: values.dni_type,
          dni: values.dni.trim(),
          gender: values.gender,
          blood_type: optional(values.blood_type),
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
              : [],
        },
      );
      onSuccess();
    } catch (error) {
      if (isAxiosError(error)) {
        const httpStatus = error.response?.status;
        const bodyStatus = (
          error.response?.data as { status?: OnboardingLinkStatus } | undefined
        )?.status;

        if (httpStatus === 410 && bodyStatus === "disabled") {
          onDisabled();
          return;
        }

        if (httpStatus === 429 && bodyStatus === "already_submitted") {
          onSuccess();
          return;
        }
      }

      const errors = serverFieldErrors(error);
      if (errors) {
        applyServerFieldErrors(form.setError, errors, EMPLOYEE_FIELD_LABELS);
        return;
      }

      notifyError(error, { action: "enviar sus datos de registro" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-4xl space-y-8">
      <header className="space-y-2 border-b border-border/70 pb-6">
        {companyName && (
          <div className="inline-flex items-center gap-1.5 rounded-md border border-border/70 bg-muted/40 px-2.5 py-1 text-xs font-medium text-muted-foreground">
            <Building2 className="size-3.5 shrink-0 text-primary" />
            <span>{companyName}</span>
          </div>
        )}
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <UserPlus className="size-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
              Registro de nuevo empleado
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Complete sus datos personales, de contacto y referencias. Recursos
              Humanos revisará esta información para completar su ficha laboral.
            </p>
          </div>
        </div>
      </header>

      <Form {...form}>
        <form
          onSubmit={(event) => {
            event.stopPropagation();
            void form.handleSubmit(
              onSubmit,
              invalidFormHandler(EMPLOYEE_FIELD_LABELS),
            )(event);
          }}
          className="space-y-6"
        >
          <EmployeeFormFields
            control={form.control as unknown as Control<EmployeeFormValues>}
            disabled={submitting}
            hidePhoto
          />

          <div className="flex flex-col-reverse items-stretch justify-between gap-4 border-t border-border/70 pt-6 sm:flex-row sm:items-center">
            <p className="text-xs leading-relaxed text-muted-foreground">
              Al enviar, sus datos quedarán pendientes de revisión por Recursos
              Humanos.
            </p>
            <Button
              type="submit"
              size="lg"
              disabled={submitting}
              className="gap-2 sm:shrink-0"
            >
              {submitting ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Send className="size-4" />
              )}
              Enviar información
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}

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

    if (info.session_action === "open_create_form" && info.redirect_path) {
      router.replace(info.redirect_path);
      return;
    }

    if (info.session_action === "redirect_dashboard") {
      router.replace(info.redirect_path || `/${company}/dashboard`);
      return;
    }

    if (user && info.session_action === "none") {
      router.replace(`/${company}/dashboard`);
    }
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
        <StatusCard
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
        <StatusCard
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
        <StatusCard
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
