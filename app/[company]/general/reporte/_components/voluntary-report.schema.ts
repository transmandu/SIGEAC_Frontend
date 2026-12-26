import { z } from "zod";

import { type FieldLabels } from "@/components/forms/mantenimiento/almacen/_components/form-feedback";
import { companyNow, parseCalendarDate, toCalendarPayload } from "@/lib/date";
import { phoneSchema } from "@/lib/phone";

export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_DESCRIPTION_LENGTH = 1000;
export const MAX_CONSEQUENCES_LENGTH = 255;

export const DANGER_LOCATIONS = [
  { value: "PZO", label: "Puerto Ordaz" },
] as const;

export const AREA_OPTIONS = [
  { value: "OPERACIONES", label: "Operaciones" },
  { value: "MANTENIMIENTO", label: "Mantenimiento" },
  { value: "ADMINISTRACION_RRHH", label: "Administración y RR. HH." },
  { value: "CONTROL_CALIDAD", label: "Control de calidad" },
  { value: "IT", label: "Tecnología e información" },
  { value: "AVSEC", label: "AVSEC" },
] as const;

export const LOCATION_OPTIONS = [
  { value: "CALLE_RODAJE", label: "Calle de rodaje" },
  { value: "HANGAR13B", label: "Hangar 13B" },
  { value: "HANGAR17/18C", label: "Hangar 17/18 C" },
  { value: "AEROPUERTO_CANAIMA", label: "Aeropuerto Canaima" },
  { value: "PLATAFORMA", label: "Plataforma" },
  { value: "PISTA_ATERRIZAJE", label: "Pista de aterrizaje" },
] as const;

export const FIELD_LABELS: FieldLabels = {
  report_number: "Código del reporte",
  identification_date: "Fecha de identificación",
  report_date: "Fecha de reporte",
  danger_location: "Base de localización",
  danger_area: "Área de identificación",
  airport_location: "Lugar de identificación",
  description: "Descripción del peligro",
  possible_consequences: "Posibles consecuencias",
  reporter_name: "Nombre",
  reporter_last_name: "Apellido",
  reporter_phone: "Teléfono",
  reporter_email: "Correo electrónico",
  image: "Imagen del reporte",
  document: "Documento PDF",
  library_folder_paths: "Carpetas en biblioteca",
};

export const toInitialDateString = (value?: string | Date | null): string => {
  if (value) {
    const parsed = parseCalendarDate(value);
    const iso = toCalendarPayload(parsed);
    if (iso) return iso;
  }
  return toCalendarPayload(companyNow()) ?? "";
};

export function createVoluntaryReportSchema({
  shouldEnableField,
  isAnonymous,
}: {
  shouldEnableField: boolean;
  isAnonymous: boolean;
}) {
  return z
    .object({
      identification_date: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, "Seleccione una fecha válida."),
      report_date: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, "Seleccione una fecha válida."),
      report_number: shouldEnableField
        ? z
            .string()
            .trim()
            .min(1, "El código del reporte es obligatorio.")
            .refine((val) => !Number.isNaN(Number(val)), {
              message: "El código debe ser numérico.",
            })
        : z
            .string()
            .trim()
            .refine((val) => val === "" || !Number.isNaN(Number(val)), {
              message: "El código debe ser numérico.",
            })
            .optional(),
      danger_location: z
        .string()
        .min(1, "Seleccione la base de localización."),
      danger_area: z.string().min(1, "Seleccione el área de identificación."),
      airport_location: z
        .string()
        .min(1, "Seleccione el lugar de identificación."),
      description: z
        .string()
        .trim()
        .min(3, "La descripción debe tener al menos 3 caracteres.")
        .max(
          MAX_DESCRIPTION_LENGTH,
          `La descripción no debe exceder los ${MAX_DESCRIPTION_LENGTH} caracteres.`,
        ),
      possible_consequences: z
        .string()
        .trim()
        .min(3, "Agregue al menos una consecuencia posible.")
        .max(
          MAX_CONSEQUENCES_LENGTH,
          `Las consecuencias no deben exceder los ${MAX_CONSEQUENCES_LENGTH} caracteres en total.`,
        ),
      reporter_name: z
        .string()
        .trim()
        .max(40, "El nombre no debe exceder los 40 caracteres.")
        .optional()
        .or(z.literal("")),
      reporter_last_name: z
        .string()
        .trim()
        .max(40, "El apellido no debe exceder los 40 caracteres.")
        .optional()
        .or(z.literal("")),
      reporter_phone: phoneSchema().optional().or(z.literal("")),
      reporter_email: z
        .string()
        .trim()
        .email("Ingrese un correo electrónico válido.")
        .max(70, "El correo electrónico no debe exceder los 70 caracteres.")
        .optional()
        .or(z.literal("")),
      image: z
        .instanceof(File)
        .refine(
          (file) => file.size <= MAX_FILE_BYTES,
          "La imagen no debe superar los 10 MB.",
        )
        .refine(
          (file) =>
            ["image/jpeg", "image/png", "image/webp"].includes(file.type),
          "Solo se admiten imágenes JPG, PNG o WebP.",
        )
        .optional(),
      document: z
        .instanceof(File)
        .refine(
          (file) => file.size <= MAX_FILE_BYTES,
          "El documento no debe superar los 10 MB.",
        )
        .refine(
          (file) => file.type === "application/pdf",
          "Solo se permiten archivos PDF.",
        )
        .optional(),
      library_folder_paths: z.array(z.string()).optional().default([]),
    })
    .superRefine((values, ctx) => {
      if (!isAnonymous) {
        if (values.reporter_name && values.reporter_name.length < 3) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["reporter_name"],
            message: "El nombre debe tener al menos 3 caracteres.",
          });
        }
        if (
          values.reporter_last_name &&
          values.reporter_last_name.length < 3
        ) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["reporter_last_name"],
            message: "El apellido debe tener al menos 3 caracteres.",
          });
        }
      }
    });
}

export type VoluntaryReportFormValues = z.infer<
  ReturnType<typeof createVoluntaryReportSchema>
>;
