import type { TagTone } from "@/components/misc/TagBadge";

/**
 * Estado del curso (`courses.status`). Debe coincidir con Course::STATUSES
 * del backend. OPEN admite inscripciones y edición; CLOSED los bloquea.
 */
export const COURSE_STATUSES = ["OPEN", "CLOSED"] as const;

export type CourseStatus = (typeof COURSE_STATUSES)[number];

const COURSE_STATUS_ES: Record<string, string> = {
  OPEN: "Abierto",
  CLOSED: "Cerrado",
  // Fallback transitorio mientras se ejecuta el backfill en tenants heredados.
  ABIERTO: "Abierto",
  CERRADO: "Cerrado",
};

export const courseStatusLabelEs = (status?: string | null) => {
  if (!status) return "N/A";
  const key = status.trim().toUpperCase();
  return COURSE_STATUS_ES[key] ?? key;
};

/** Tono unificado del estado del curso (OPEN = emerald, CLOSED = slate). */
export const courseStatusTone = (status?: string | null): TagTone => {
  const key = status?.trim().toUpperCase();
  if (key === "OPEN" || key === "ABIERTO") return "emerald";
  if (key === "CLOSED" || key === "CERRADO") return "slate";
  return "slate";
};

/** Indica si un curso está cerrado (acepta el código canónico CLOSED y el legado CERRADO). */
export const isCourseClosedStatus = (status?: string | null): boolean => {
  const key = status?.trim().toUpperCase();
  return key === "CLOSED" || key === "CERRADO";
};

/** Igual que courseStatusLabelEs, en mayúsculas: "ABIERTO". */
export const courseStatusLabelEsUpper = (status?: string | null) =>
  courseStatusLabelEs(status).toLocaleUpperCase("es");

/**
 * Vigencia del entrenamiento del empleado (`employee_training.status`), derivada
 * de su fecha de expiración. Debe coincidir con EmployeeTraining::STATUSES.
 */
export const TRAINING_STATUSES = [
  "VALIDO",
  "PROXIMO_A_VENCER",
  "VENCIDO",
  "PENDIENTE",
] as const;

export type TrainingStatus = (typeof TRAINING_STATUSES)[number];

const TRAINING_STATUS_ES: Record<string, string> = {
  VALIDO: "Válido",
  PROXIMO_A_VENCER: "Próximo a vencer",
  VENCIDO: "Vencido",
  PENDIENTE: "Pendiente",
};

export const trainingStatusLabelEs = (status?: string | null) => {
  if (!status) return "N/A";
  const key = status.trim().toUpperCase();
  return TRAINING_STATUS_ES[key] ?? key;
};

export const trainingStatusTone = (status?: string | null): TagTone => {
  const key = status?.trim().toUpperCase();
  if (key === "VALIDO") return "emerald";
  if (key === "PROXIMO_A_VENCER") return "amber";
  if (key === "VENCIDO") return "rose";
  return "slate";
};

/** Igual que trainingStatusLabelEs, en mayúsculas: "VÁLIDO". */
export const trainingStatusLabelEsUpper = (status?: string | null) =>
  trainingStatusLabelEs(status).toLocaleUpperCase("es");

/** Eventos de la línea de tiempo del entrenamiento (employee_training_history). */
export const TRAINING_EVENT_ES: Record<string, string> = {
  VENCIDO: "Vencido",
  RENOVADO: "Renovado",
  INICIAL_TOMADO: "Inicial tomado",
};

export const trainingEventLabelEs = (event?: string | null) => {
  if (!event) return "N/A";
  return TRAINING_EVENT_ES[event.trim().toUpperCase()] ?? event;
};
