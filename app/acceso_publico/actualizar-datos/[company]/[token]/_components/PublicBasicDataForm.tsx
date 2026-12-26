"use client";

import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { isAxiosError } from "axios";
import { Building2, IdCard, Loader2, Save, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

import {
  BASIC_DATA_FIELD_LABELS,
  buildBasicDataSchema,
  diffBasicData,
  toBasicDataValues,
  type BasicDataValues,
} from "@/components/forms/general/basicDataSchema";
import { EmployeeBasicDataFormFields } from "@/components/forms/general/EmployeeBasicDataFormFields";
import {
  applyServerFieldErrors,
  invalidFormHandler,
  serverFieldErrors,
} from "@/components/forms/mantenimiento/almacen/_components/form-feedback";
import { TagBadge } from "@/components/misc/TagBadge";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import axiosInstance from "@/lib/axios";
import { notifyError } from "@/lib/notify-error";
import { zodResolver } from "@/lib/zod-resolver";

import type { LinkStatus, VerifiedEmployee } from "./PublicUpdateStatusCard";

export function PublicBasicDataForm({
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
  const schema = useMemo(() => buildBasicDataSchema(employee), [employee]);

  const form = useForm<BasicDataValues>({
    resolver: zodResolver(schema),
    defaultValues: toBasicDataValues(employee),
  });

  const documentLabel =
    `${employee.dni_type ? `${employee.dni_type}-` : ""}${employee.dni}`.toUpperCase();

  const onSubmit = async (values: BasicDataValues) => {
    const diff = diffBasicData(employee, values);

    if (!diff) {
      toast.info("No realizó cambios en sus datos.");
      return;
    }

    setSubmitting(true);
    try {
      await axiosInstance.patch(`/${company}/public/employee-update/${token}`, {
        dni,
        ...diff,
      });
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
        applyServerFieldErrors(form.setError, errors, BASIC_DATA_FIELD_LABELS);
        return;
      }

      notifyError(error, { action: "actualizar sus datos básicos" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-4xl space-y-8">
      <header className="space-y-2 border-b border-border/70 pb-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {companyName && (
            <div className="inline-flex items-center gap-1.5 rounded-md border border-border/70 bg-muted/40 px-2.5 py-1 text-xs font-medium text-muted-foreground">
              <Building2 className="size-3.5 shrink-0 text-primary" />
              <span>{companyName}</span>
            </div>
          )}

          <TagBadge tone="emerald" icon={ShieldCheck}>
            Identidad verificada
          </TagBadge>
        </div>

        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <IdCard className="size-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
              Actualizar datos básicos
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              <span className="font-medium text-foreground">
                {employee.full_name}
              </span>
              {" · "}
              <span className="font-mono">{documentLabel}</span>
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
              invalidFormHandler(BASIC_DATA_FIELD_LABELS),
            )(event);
          }}
          className="space-y-6"
        >
          <EmployeeBasicDataFormFields
            control={form.control}
            employee={employee}
            disabled={submitting}
          />

          <div className="flex flex-col-reverse items-stretch justify-between gap-4 border-t border-border/70 pt-6 sm:flex-row sm:items-center">
            <p className="text-xs leading-relaxed text-muted-foreground">
              Al guardar, este enlace se marcará como utilizado y dejará de
              estar disponible.
            </p>
            <Button
              type="submit"
              size="lg"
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
