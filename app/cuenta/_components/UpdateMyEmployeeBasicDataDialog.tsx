"use client";

import { useMemo } from "react";
import { useForm } from "react-hook-form";
import { IdCard } from "lucide-react";

import { FormDialogContent } from "@/components/dialogs/shared/FormDialogContent";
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
import { ArticleFormShell } from "@/components/forms/mantenimiento/almacen/articulos/ArticleFormShell";
import { Dialog } from "@/components/ui/dialog";
import { Form } from "@/components/ui/form";
import { useCompanyTimezone } from "@/hooks/general/useCompanyTimezone";
import {
  useUpdateMyEmployee,
  type MyEmployee,
} from "@/hooks/sistema/usuario/useMyEmployee";
import { zodResolver } from "@/lib/zod-resolver";

function UpdateMyEmployeeBasicDataForm({
  employee,
  companySlug,
  onSuccess,
}: {
  employee: MyEmployee;
  companySlug: string;
  onSuccess: () => void;
}) {
  const updateMyEmployee = useUpdateMyEmployee();
  const timeZone = useCompanyTimezone();
  const cooldowns = employee.basic_data_cooldowns ?? {};
  const schema = useMemo(() => buildBasicDataSchema(employee), [employee]);

  const form = useForm<BasicDataValues>({
    resolver: zodResolver(schema),
    defaultValues: toBasicDataValues(employee),
  });

  const onSubmit = async (values: BasicDataValues) => {
    const data = diffBasicData(employee, values);

    if (!data) {
      onSuccess();
      return;
    }

    try {
      await updateMyEmployee.mutateAsync({
        company: companySlug,
        data,
      });
      onSuccess();
    } catch (error) {
      const errors = serverFieldErrors(error);
      if (errors) {
        applyServerFieldErrors(
          form.setError,
          errors,
          BASIC_DATA_FIELD_LABELS,
        );
      }
    }
  };

  const busy = updateMyEmployee.isPending;

  return (
    <Form {...form}>
      <ArticleFormShell
        busy={busy}
        canSave={form.formState.isDirty}
        submitLabel="Guardar cambios"
        onCancel={onSuccess}
        onSubmit={(event) => {
          event.stopPropagation();
          void form.handleSubmit(
            onSubmit,
            invalidFormHandler(BASIC_DATA_FIELD_LABELS),
          )(event);
        }}
      >
        <EmployeeBasicDataFormFields
          control={form.control}
          employee={employee}
          disabled={busy}
          cooldowns={cooldowns}
          timeZone={timeZone}
        />
      </ArticleFormShell>
    </Form>
  );
}

export default function UpdateMyEmployeeBasicDataDialog({
  open,
  onOpenChange,
  employee,
  companySlug,
  companyName,
  locationName,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employee: MyEmployee;
  companySlug?: string;
  companyName?: string | null;
  locationName?: string | null;
}) {
  const resolvedSlug = companySlug ?? employee.employee_company;
  const contextParts = [companyName, locationName].filter(Boolean);
  const description = contextParts.length
    ? `Actualice los datos de su ficha personal en ${contextParts.join(" · ")}.`
    : "Actualice los datos de su ficha personal.";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <FormDialogContent
        icon={IdCard}
        title="Actualizar datos básicos"
        description={description}
        className="sm:max-w-2xl"
      >
        {open && (
          <UpdateMyEmployeeBasicDataForm
            employee={employee}
            companySlug={resolvedSlug}
            onSuccess={() => onOpenChange(false)}
          />
        )}
      </FormDialogContent>
    </Dialog>
  );
}
