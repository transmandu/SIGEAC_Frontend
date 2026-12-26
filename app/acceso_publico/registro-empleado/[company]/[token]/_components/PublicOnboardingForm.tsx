"use client";

import { useMemo, useState } from "react";
import { useForm, type Control } from "react-hook-form";
import { isAxiosError } from "axios";
import { Building2, Loader2, Send, UserPlus } from "lucide-react";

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
import axiosInstance from "@/lib/axios";
import { notifyError } from "@/lib/notify-error";
import { zodResolver } from "@/lib/zod-resolver";

import type { OnboardingLinkStatus } from "./OnboardingStatusCard";

const optional = (value: string) => value.trim() || undefined;

export function PublicOnboardingForm({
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
