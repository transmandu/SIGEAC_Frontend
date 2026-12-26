import { z } from "zod";

import { type FieldLabels } from "@/components/forms/mantenimiento/almacen/_components/form-feedback";
import { companyNow, parseCalendarDate, toCalendarPayload } from "@/lib/date";
import { phoneSchema } from "@/lib/phone";

export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const TIME_REGEX = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;

// Valores persistidos por el backend en JSON; se conservan intactos.
export const INCIDENT_OPTIONS = [
  "La aereonave aterriza quedándose solo con el combustible de reserva o menos",
  "Incursion en pista o calle de rodaje ( RUNAWAY INCURSION-RI)",
  "Aproximacion no estabilizada por debajo de los 500 pies VRF o 1000 PIES IRF",
  "Despresurizacion",
  "Salida de pista - RUNAWAY INCURSION",
  "Derrame de combustible",
  "Error  de navegacion con desviacion significativa de la ruta",
  "Casi colision (RESOLUCION ACVSORY-RA)",
  "Despegue abortado(REJETED TAKE OFF-RTO)",
  "Falla de motor",
  "Tail Strike",
  "Impacto con aves",
  "Aterrizaje fuerte (HARD LANDING)",
  "Alerta de fuego o humo",
  "Wind Shear",
  "El avion es evacuado",
  "Fallo en los controles de vuelo",
  "Parametros de vuelo anormales",
] as const;

export const FIELD_LABELS: FieldLabels = {
  report_number: "Código del reporte",
  incident_location: "Lugar del incidente",
  description: "Descripción del suceso",
  incident_date: "Fecha del incidente",
  report_date: "Fecha del reporte",
  flight_time: "Hora de vuelo",
  incident_time: "Hora del incidente",
  pilot_id: "Capitán",
  copilot_id: "Primer Oficial",
  aircraft_id: "Aeronave",
  flight_number: "Número de vuelo",
  flight_origin: "Origen del vuelo",
  flight_destiny: "Destino del vuelo",
  flight_alt_destiny: "Destino alterno",
  incidents: "Incidentes",
  other_incidents: "Otros incidentes",
  email: "Correo electrónico",
  phone_number: "Teléfono",
  image: "Imagen del suceso",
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

export const parseInitialIncidents = (raw?: string | null): string[] => {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((v) => typeof v === "string")
      : [];
  } catch {
    return [];
  }
};

export function createObligatoryReportSchema({
  shouldEnableField,
  showOtherInput,
}: {
  shouldEnableField: boolean;
  showOtherInput: boolean;
}) {
  return z
    .object({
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
      incident_location: z
        .string()
        .trim()
        .min(3, "El lugar del incidente debe tener al menos 3 caracteres.")
        .max(50, "El lugar del incidente no debe exceder los 50 caracteres."),
      description: z
        .string()
        .trim()
        .min(3, "La descripción del suceso es obligatoria."),
      report_date: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, "Seleccione una fecha válida."),
      incident_date: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, "Seleccione una fecha válida."),
      incident_time: z
        .string()
        .regex(TIME_REGEX, "Ingrese una hora válida en formato 24 h."),
      flight_time: z
        .string()
        .regex(TIME_REGEX, "Ingrese una hora válida en formato 24 h."),
      pilot_id: z.string().min(1, "Seleccione el Capitán."),
      copilot_id: z.string().min(1, "Seleccione el Primer Oficial."),
      aircraft_id: z.string().min(1, "Seleccione la aeronave."),
      flight_number: z.string().trim().min(1, "Ingrese el número de vuelo."),
      flight_origin: z
        .string()
        .trim()
        .min(3, "El origen del vuelo debe tener al menos 3 caracteres.")
        .max(50, "El origen del vuelo no debe exceder los 50 caracteres."),
      flight_destiny: z
        .string()
        .trim()
        .min(3, "El destino del vuelo debe tener al menos 3 caracteres.")
        .max(4, "El destino del vuelo no debe exceder los 4 caracteres."),
      flight_alt_destiny: z
        .string()
        .trim()
        .min(3, "El destino alterno debe tener al menos 3 caracteres.")
        .max(4, "El destino alterno no debe exceder los 4 caracteres."),
      incidents: z.array(z.string()).optional().default([]),
      other_incidents: z.string().trim().optional().default(""),
      email: z
        .string()
        .trim()
        .email("Ingrese un correo electrónico válido.")
        .max(255, "El correo electrónico no debe exceder los 255 caracteres.")
        .optional()
        .or(z.literal("")),
      phone_number: phoneSchema().optional().or(z.literal("")),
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
      const hasIncidents = (values.incidents?.length ?? 0) > 0;
      const hasOther = (values.other_incidents ?? "").trim() !== "";
      if (!hasIncidents && !hasOther) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [showOtherInput ? "other_incidents" : "incidents"],
          message: showOtherInput
            ? "Describa el incidente ocurrido."
            : "Seleccione al menos un incidente o active «Otros incidentes».",
        });
      }
    });
}

export type ObligatoryReportFormValues = z.infer<
  ReturnType<typeof createObligatoryReportSchema>
>;
