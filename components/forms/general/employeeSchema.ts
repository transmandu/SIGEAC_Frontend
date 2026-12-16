import { z } from "zod";

import { phoneSchema, toPhoneValue } from "@/lib/phone";
import type { Employee } from "@/types";
import { companyNow, toCalendarPayload } from "@/lib/date";

export const BLOOD_TYPES = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
export const DNI_TYPES = ["V", "E"] as const;
export const RIF_TYPES = ["V", "E", "J", "G"] as const;

export const MARITAL_STATUS_OPTIONS = [
  { id: "SINGLE", label: "Soltero/a" },
  { id: "MARRIED", label: "Casado/a" },
  { id: "COHABITING", label: "Unión estable" },
  { id: "DIVORCED", label: "Divorciado/a" },
  { id: "WIDOWED", label: "Viudo/a" },
] as const;

export const MARITAL_STATUS_LABELS: Record<string, string> = Object.fromEntries(
  MARITAL_STATUS_OPTIONS.map((o) => [o.id, o.label]),
);

export const EDUCATION_LEVEL_OPTIONS = [
  { id: "PRIMARY", label: "Primaria" },
  { id: "HIGH_SCHOOL", label: "Bachillerato" },
  { id: "TECHNICAL_MEDIUM", label: "Técnico Medio" },
  { id: "TSU", label: "Técnico Superior Universitario (TSU)" },
  { id: "BACHELOR", label: "Licenciado/a" },
  { id: "ENGINEER", label: "Ingeniero/a" },
  { id: "LAWYER", label: "Abogado/a" },
  { id: "DOCTOR_MD", label: "Médico/a" },
  { id: "OTHER_UNIVERSITY", label: "Otro título universitario" },
  { id: "SPECIALIZATION", label: "Especialización" },
  { id: "MASTER", label: "Maestría" },
  { id: "DOCTORATE", label: "Doctorado" },
] as const;

export const EDUCATION_LEVEL_LABELS: Record<string, string> =
  Object.fromEntries(EDUCATION_LEVEL_OPTIONS.map((o) => [o.id, o.label]));

export const RELATIONSHIP_OPTIONS = [
  { id: "MADRE", label: "Madre" },
  { id: "PADRE", label: "Padre" },
  { id: "HERMANO / HERMANA", label: "Hermano / Hermana" },
  { id: "CÓNYUGE / PAREJA", label: "Cónyuge / Pareja" },
  { id: "HIJO / HIJA", label: "Hijo / Hija" },
  { id: "TÍO / TÍA", label: "Tío / Tía" },
  { id: "PRIMO / PRIMA", label: "Primo / Prima" },
  { id: "ABUELO / ABUELA", label: "Abuelo / Abuela" },
  { id: "AMIGO / AMIGA", label: "Amigo / Amiga" },
  { id: "COMPAÑERO DE TRABAJO", label: "Compañero / Compañera de trabajo" },
  { id: "VECINO / VECINA", label: "Vecino / Vecina" },
  { id: "OTRO FAMILIAR", label: "Otro familiar" },
  { id: "OTRO", label: "Otro" },
] as const;

export const personalReferenceSchema = z.object({
  first_name: z
    .string()
    .trim()
    .min(1, { message: "Ingrese el nombre." })
    .max(255, { message: "No puede superar los 255 caracteres." }),
  last_name: z
    .string()
    .trim()
    .min(1, { message: "Ingrese el apellido." })
    .max(255, { message: "No puede superar los 255 caracteres." }),
  relationship: z.string().trim().max(100),
  phone: phoneSchema({ required: true }),
  years_known: z
    .string()
    .trim()
    .refine(
      (value) =>
        value === "" || (/^\d{1,2}$/.test(value) && Number(value) <= 99),
      { message: "Ingrese un número entre 0 y 99." },
    ),
  address: z.string().trim().max(255),
  parish: z.string().trim().max(100),
  municipality: z.string().trim().max(100),
  city: z.string().trim().max(100),
  state: z.string().trim().max(100),
  country: z.string().trim().max(100),
});

/** Sin acceso al sistema, vincular un usuario que ya existe o crear uno nuevo. */
export type AccessMode = "none" | "existing" | "new";

const same = (a: string | null | undefined, b: string | null | undefined) =>
  (a ?? "").trim().toLowerCase() === (b ?? "").trim().toLowerCase();

/** Hoy en la zona de la compañía, como yyyy-MM-dd. */
const today = () => toCalendarPayload(companyNow()) ?? "";

/** Lo mínimo de otro empleado para detectar cédula o correo repetidos antes de enviar. */
export type KnownEmployee = Pick<Employee, "id" | "dni" | "email">;

export interface EmployeeSchemaOptions {
  /** Todos los empleados conocidos (activos e inactivos), para los duplicados. */
  employees?: KnownEmployee[];
  /** El empleado que se edita: se ignora a sí mismo y la cédula no se revisa. */
  current?: Employee;
}

const employeeObject = ({ current }: EmployeeSchemaOptions) =>
  z.object({
    first_name: z
      .string()
      .trim()
      .min(1, { message: "Ingrese el nombre." })
      .max(255, { message: "No puede superar los 255 caracteres." }),
    middle_name: z.string().trim().max(255),
    last_name: z
      .string()
      .trim()
      .min(1, { message: "Ingrese el apellido." })
      .max(255, { message: "No puede superar los 255 caracteres." }),
    second_last_name: z.string().trim().max(255),
    dni_type: z.enum(DNI_TYPES),
    dni: z
      .string()
      .trim()
      .regex(/^\d{5,20}$/, {
        message:
          "La cédula solo admite de 5 a 20 dígitos, sin letras, puntos ni espacios.",
      }),
    gender: z.enum(["MALE", "FEMALE"], { message: "Seleccione el género." }),
    blood_type: z.string(),
    marital_status: z.string(),
    rif_type: z.string(),
    rif: z
      .string()
      .trim()
      .refine((value) => value === "" || /^\d{5,15}$/.test(value), {
        message: "El RIF solo admite de 5 a 15 dígitos, sin letras ni guiones.",
      }),
    education_level: z.string(),
    birth_date: z.string().refine((value) => value === "" || value <= today(), {
      message: "La fecha de nacimiento no puede ser futura.",
    }),
    email: z
      .string()
      .trim()
      .refine((value) => value === "" || z.email().safeParse(value).success, {
        message: "Escriba un correo válido.",
      }),
    phone: phoneSchema({ keep: current?.phone }),
    address: z.string().trim().max(255),
    country: z.string().trim().max(100),
    state: z.string().trim().max(100),
    city: z.string().trim().max(100),
    municipality: z.string().trim().max(100),
    parish: z.string().trim().max(100),
    personal_references: z
      .array(personalReferenceSchema)
      .max(3, { message: "Puede registrar hasta 3 referencias personales." }),
    /** Vacío = sin usuario. */
    user_id: z.string(),
    profile_photo: z.instanceof(File).optional(),
    remove_photo: z.boolean(),
  });

/** Lo que se pide para crear un usuario junto con el empleado. */
export const newUserSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, { message: "Mínimo 3 caracteres." })
    .max(255, { message: "No puede superar los 255 caracteres." }),
  password: z.string().min(5, { message: "Mínimo 5 caracteres." }),
  email: z.email({ message: "Escriba un correo válido." }),
  company_id: z.string().min(1, { message: "Seleccione la empresa." }),
  location_ids: z
    .array(z.number())
    .min(1, { message: "Seleccione al menos una ubicación." }),
  role_ids: z
    .array(z.string())
    .min(1, { message: "Seleccione al menos un rol." }),
  module_ids: z.array(z.number()),
});

export type NewUserValues = z.infer<typeof newUserSchema>;

/** Cédula y correo repetidos entre los empleados ya conocidos. */
const checkDuplicates = (
  { employees, current }: EmployeeSchemaOptions,
  values: { dni: string; email: string },
  ctx: z.RefinementCtx,
) => {
  const others = (employees ?? []).filter(
    (employee) => employee.id !== current?.id,
  );

  if (!current && others.some((other) => same(other.dni, values.dni))) {
    ctx.addIssue({
      code: "custom",
      path: ["dni"],
      message: "Ya existe un empleado con esa cédula.",
    });
  }

  if (
    values.email !== "" &&
    others.some((other) => same(other.email, values.email))
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["email"],
      message: "Ya hay un empleado con ese correo.",
    });
  }
};

/**
 * Esquema de la ficha del empleado. Obligatorios los que la base exige (nombre,
 * apellido, cédula y género); el resto se puede dejar vacío. El cargo, el
 * departamento y la sede no son de la ficha: viven en su historial laboral. La cédula y el correo no se pueden repetir: el servidor lo vuelve a
 * comprobar, esto solo lo adelanta.
 */
export const buildEmployeeSchema = (options: EmployeeSchemaOptions = {}) =>
  employeeObject(options).superRefine((values, ctx) =>
    checkDuplicates(options, values, ctx),
  );

/**
 * Alta: lo mismo más su primera asignación y el acceso al sistema. Con "crear usuario" se exigen
 * también los datos de la cuenta; con "vincular", el usuario elegido.
 */
export const buildCreateEmployeeSchema = (
  options: EmployeeSchemaOptions = {},
) =>
  employeeObject(options)
    .extend({
      /** Primera asignación del empleado: dónde y como qué ingresa. */
      job_title_id: z.string().min(1, { message: "Seleccione el cargo." }),
      department_id: z
        .string()
        .min(1, { message: "Seleccione el departamento." }),
      location_id: z.string().min(1, { message: "Seleccione la sede." }),
      /** Vacío = hoy. */
      start_date: z
        .string()
        .refine((value) => value === "" || value <= today(), {
          message: "La fecha de ingreso no puede ser futura.",
        }),
      access: z.enum(["none", "existing", "new"]),
      new_user: z.object({
        username: z.string(),
        password: z.string(),
        email: z.string(),
        company_id: z.string(),
        location_ids: z.array(z.number()),
        role_ids: z.array(z.string()),
        module_ids: z.array(z.number()),
      }),
    })
    .superRefine((values, ctx) => {
      checkDuplicates(options, values, ctx);

      if (values.access === "existing" && values.user_id === "") {
        ctx.addIssue({
          code: "custom",
          path: ["user_id"],
          message: "Elija el usuario que se va a vincular.",
        });
      }

      if (values.access === "new") {
        const result = newUserSchema.safeParse(values.new_user);

        if (!result.success) {
          for (const issue of result.error.issues) {
            ctx.addIssue({
              code: "custom",
              path: ["new_user", ...issue.path],
              message: issue.message,
            });
          }
        }
      }
    });

export type EmployeeFormValues = z.infer<
  ReturnType<typeof buildEmployeeSchema>
>;
export type CreateEmployeeFormValues = z.infer<
  ReturnType<typeof buildCreateEmployeeSchema>
>;

export const EMPLOYEE_FIELD_LABELS: Record<string, string> = {
  first_name: "Nombre",
  middle_name: "Segundo nombre",
  last_name: "Apellido",
  second_last_name: "Segundo apellido",
  dni_type: "Tipo de documento",
  dni: "Cédula",
  gender: "Género",
  blood_type: "Tipo de sangre",
  marital_status: "Estado civil",
  rif_type: "Tipo de RIF",
  rif: "RIF",
  education_level: "Nivel académico",
  birth_date: "Fecha de nacimiento",
  email: "Correo",
  phone: "Teléfono",
  address: "Dirección",
  country: "País",
  state: "Estado",
  city: "Ciudad",
  municipality: "Municipio",
  parish: "Parroquia",
  personal_references: "Referencias personales",
  start_date: "Fecha de ingreso",
  job_title_id: "Cargo",
  department_id: "Departamento",
  location_id: "Sede",
  user_id: "Usuario",
  profile_photo: "Foto",
  "new_user.username": "Nombre de usuario",
  "new_user.password": "Contraseña",
  "new_user.email": "Correo del usuario",
  "new_user.company_id": "Empresa",
  "new_user.location_ids": "Ubicaciones del usuario",
  "new_user.role_ids": "Roles",
};

/** Valores iniciales de la edición, tal como están guardados. */
export const employeeToValues = (employee: Employee): EmployeeFormValues => ({
  first_name: employee.first_name ?? "",
  middle_name: employee.middle_name ?? "",
  last_name: employee.last_name ?? "",
  second_last_name: employee.second_last_name ?? "",
  dni_type: (DNI_TYPES as readonly string[]).includes(employee.dni_type)
    ? (employee.dni_type as (typeof DNI_TYPES)[number])
    : "V",
  dni: employee.dni ?? "",
  gender: employee.gender,
  blood_type: employee.blood_type ?? "",
  marital_status: employee.marital_status ?? "",
  rif_type:
    employee.rif_type &&
    (RIF_TYPES as readonly string[]).includes(employee.rif_type)
      ? employee.rif_type
      : "V",
  rif: employee.rif ?? "",
  education_level: employee.education_level ?? "",
  birth_date: employee.birth_date ?? "",
  email: employee.email ?? "",
  phone: toPhoneValue(employee.phone),
  address: employee.address ?? "",
  country: employee.country ?? "",
  state: employee.state ?? "",
  city: employee.city ?? "",
  municipality: employee.municipality ?? "",
  parish: employee.parish ?? "",
  personal_references: (employee.personal_references ?? []).map((ref) => ({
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
  user_id: employee.user_id ? String(employee.user_id) : "",
  profile_photo: undefined,
  remove_photo: false,
});

const FIELDS_TO_COMPARE = [
  "first_name",
  "middle_name",
  "last_name",
  "second_last_name",
  "dni_type",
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
  "user_id",
] as const;

const normalizeRefsForCompare = (
  refs: EmployeeFormValues["personal_references"],
) =>
  refs.map((r) => ({
    first_name: r.first_name.trim().toUpperCase(),
    last_name: r.last_name.trim().toUpperCase(),
    relationship: r.relationship.trim().toUpperCase(),
    phone: r.phone.trim(),
    years_known: r.years_known.trim() ? Number(r.years_known.trim()) : null,
    address: r.address.trim() || null,
    parish: r.parish.trim().toUpperCase() || null,
    municipality: r.municipality.trim().toUpperCase() || null,
    city: r.city.trim().toUpperCase() || null,
    state: r.state.trim().toUpperCase() || null,
    country: r.country.trim().toUpperCase() || null,
  }));

const UPPERCASED_COMPARE_FIELDS = new Set<keyof EmployeeFormValues>([
  "first_name",
  "middle_name",
  "last_name",
  "second_last_name",
  "country",
  "state",
  "city",
  "municipality",
  "parish",
]);

/**
 * Solo lo que el usuario cambió, como FormData. Un campo opcional que quedó
 * vacío viaja vacío: el servidor lo guarda como "sin dato", que es como se borra
 * un valor. Devuelve `null` si no hay nada que enviar.
 */
export const diffEmployee = (
  employee: Employee,
  values: EmployeeFormValues,
): FormData | null => {
  const original = employeeToValues(employee);
  const formData = new FormData();
  let changed = false;

  for (const key of FIELDS_TO_COMPARE) {
    const rawNext = String(values[key] ?? "").trim();
    const rawOrig = String(original[key] ?? "").trim();
    const uppercased = UPPERCASED_COMPARE_FIELDS.has(key);
    const next = uppercased ? rawNext.toUpperCase() : rawNext;
    const orig = uppercased ? rawOrig.toUpperCase() : rawOrig;

    if (next === orig) continue;

    formData.append(key, next);
    changed = true;
  }

  // Si se ingresó o cambió el RIF y rif_type no cambió respecto al default "V", enviar rif_type también.
  if (formData.has("rif") && values.rif.trim() && !formData.has("rif_type")) {
    formData.append("rif_type", values.rif_type || "V");
  }

  const nextRefs = normalizeRefsForCompare(values.personal_references);
  const origRefs = normalizeRefsForCompare(original.personal_references);
  if (JSON.stringify(nextRefs) !== JSON.stringify(origRefs)) {
    formData.append("personal_references", JSON.stringify(nextRefs));
    changed = true;
  }

  if (values.profile_photo) {
    formData.append("profile_photo", values.profile_photo);
    changed = true;
  } else if (values.remove_photo) {
    formData.append("remove_photo", "1");
    changed = true;
  }

  return changed ? formData : null;
};
