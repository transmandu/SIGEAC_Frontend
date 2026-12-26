"use client";

import { useForm } from "react-hook-form";
import { z } from "zod";
import { FileText, Plus } from "lucide-react";

import { zodResolver } from "@/lib/zod-resolver";
import { useCompanyStore } from "@/stores/CompanyStore";
import { useCreateCourseExam } from "@/actions/general/cursos/actions";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { DateField } from "@/components/misc/DateField";
import { DialogButton } from "@/components/misc/DialogButton";
import { FormDialogFooter } from "@/components/dialogs/shared/FormDialogContent";
import {
  PanelFieldLabel,
  PanelSection,
} from "@/components/forms/PanelSection";
import {
  fieldClass,
  textareaClass,
} from "@/components/forms/mantenimiento/almacen/_components/form-theme";

interface FormProps {
  onClose: () => void;
  courseId: string;
}

const FormSchema = z.object({
  name: z.string().trim().min(1, "El nombre es obligatorio."),
  description: z.string().trim().min(1, "La descripción es obligatoria."),
  exam_date: z.string().min(1, "La fecha es obligatoria."),
});

type FormSchemaType = z.infer<typeof FormSchema>;

export function CreateExamForm({ onClose, courseId }: FormProps) {
  const { selectedCompany } = useCompanyStore();
  const { createCourseExam } = useCreateCourseExam();

  const form = useForm<FormSchemaType>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      name: "",
      description: "",
      exam_date: "",
    },
  });

  const onSubmit = async (data: FormSchemaType) => {
    if (!data.exam_date || !selectedCompany?.slug) return;

    try {
      await createCourseExam.mutateAsync({
        company: selectedCompany.slug,
        course_id: courseId,
        data: {
          name: data.name,
          description: data.description,
          exam_date: data.exam_date,
        },
      });
      onClose();
    } catch {
      // El error se notifica en el hook de mutación.
    }
  };

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="flex flex-col gap-4"
      >
        <PanelSection icon={FileText} title="Datos del examen" compact>
          <div className="flex flex-col gap-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <PanelFieldLabel>Nombre del examen *</PanelFieldLabel>
                  <FormControl>
                    <Input
                      placeholder="Ej.: Examen final"
                      className={fieldClass}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="exam_date"
              render={({ field }) => (
                <FormItem>
                  <PanelFieldLabel>Fecha del examen *</PanelFieldLabel>
                  <FormControl>
                    <DateField
                      value={field.value}
                      onChange={field.onChange}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <PanelFieldLabel>Descripción *</PanelFieldLabel>
                  <FormControl>
                    <Textarea
                      rows={3}
                      placeholder="Detalles o alcance de la evaluación"
                      className={textareaClass}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </PanelSection>

        <FormDialogFooter className="-mx-4 sm:-mx-6">
          <DialogButton
            tone="cancel"
            disabled={createCourseExam.isPending}
            onClick={onClose}
          >
            Cancelar
          </DialogButton>
          <DialogButton
            type="submit"
            tone="primary"
            icon={<Plus className="h-4 w-4" />}
            busy={createCourseExam.isPending}
            className="min-w-35"
          >
            Guardar examen
          </DialogButton>
        </FormDialogFooter>
      </form>
    </Form>
  );
}
