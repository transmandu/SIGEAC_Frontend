import { z } from "zod";

import {
  BLOOD_TYPES,
  EDUCATION_LEVEL_OPTIONS,
  MARITAL_STATUS_OPTIONS,
  personalReferenceSchema,
  RIF_TYPES,
} from "@/components/forms/general/employeeSchema";
import type { UpdateMyEmployeeBasicDataPayload } from "@/hooks/sistema/usuario/useMyEmployee";
import { companyNow, toCalendarPayload } from "@/lib/date";
import { phoneSchema, toPhoneValue } from "@/lib/phone";
import type { EmployeePersonalReference } from "@/types";

export interface BasicDataEmployeeSource {
  blood_type?: string | null;
  marital_status?: string | null;
  rif_type?: string | null;
  rif?: string | null;
  education_level?: string | null;
  birth_date?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  country?: string | null;
  state?: string | null;
  city?: string | null;
  municipality?: string | null;
  parish?: string | null;
  personal_references?: EmployeePersonalReference[];
}

export const BASIC_DATA_FIELD_LABELS: Record<string, string> = {
  email: "Correo personal",
  blood_type: "Tipo de sangre",
  marital_status: "Estado civil",
  rif_type: "Tipo de RIF",
  rif: "RIF",
  education_level: "Nivel académico",
  phone: "Teléfono",
  birth_date: "Fecha de nacimiento",
  address: "Dirección",
  country: "País",
  state: "Estado",
  city: "Ciudad",
  municipality: "Municipio",
  parish: "Parroquia",
  personal_references: "Referencias personales",
};

const VALID_MARITAL = new Set<string>(MARITAL_STATUS_OPTIONS.map((o) => o.id));
const VALID_EDUCATION = new Set<string>(
  EDUCATION_LEVEL_OPTIONS.map((o) => o.id),
);
const VALID_RIF = new Set<string>(RIF_TYPES);

const today = () => toCalendarPayload(companyNow()) ?? "";

export const buildBasicDataSchema = (employee: BasicDataEmployeeSource) => {
  const existingRefsById = new Map(
    (employee.personal_references ?? [])
      .filter((r) => r.id != null)
      .map((r) => [r.id as number, r]),
  );

  const referenceItemSchema = personalReferenceSchema
    .extend({
      id: z.number().nullable().optional(),
    })
    .superRefine((ref, ctx) => {
      if (ref.id == null) return;
      const existing = existingRefsById.get(ref.id);
      if (!existing) return;

      const checks = [
        ["address", "la dirección"],
        ["country", "el país"],
        ["state", "el estado"],
        ["city", "la ciudad"],
        ["municipality", "el municipio"],
        ["parish", "la parroquia"],
      ] as const;

      for (const [key, label] of checks) {
        const hadValue = Boolean(existing[key]?.trim());
        if (hadValue && !ref[key].trim()) {
          ctx.addIssue({
            code: "custom",
            path: [key],
            message: `No puede dejar ${label} de esta referencia vacío.`,
          });
        }
      }
    });

  return z.object({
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
    marital_status: z
      .string()
      .refine((value) => !employee.marital_status || value.trim() !== "", {
        message: "No puede dejar el estado civil vacío.",
      })
      .refine((value) => value === "" || VALID_MARITAL.has(value), {
        message: "Seleccione un estado civil válido.",
      }),
    rif_type: z
      .string()
      .refine((value) => value === "" || VALID_RIF.has(value), {
        message: "Seleccione un tipo de RIF válido.",
      }),
    rif: z
      .string()
      .trim()
      .refine((value) => !employee.rif || value !== "", {
        message: "No puede dejar el RIF vacío.",
      })
      .refine((value) => value === "" || /^\d{5,15}$/.test(value), {
        message: "El RIF solo admite de 5 a 15 dígitos, sin letras ni guiones.",
      }),
    education_level: z
      .string()
      .refine((value) => !employee.education_level || value.trim() !== "", {
        message: "No puede dejar el nivel académico vacío.",
      })
      .refine((value) => value === "" || VALID_EDUCATION.has(value), {
        message: "Seleccione un nivel académico válido.",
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
    country: z
      .string()
      .trim()
      .max(100)
      .refine((value) => !employee.country || value !== "", {
        message: "No puede dejar el país vacío.",
      }),
    state: z
      .string()
      .trim()
      .max(100)
      .refine((value) => !employee.state || value !== "", {
        message: "No puede dejar el estado vacío.",
      }),
    city: z
      .string()
      .trim()
      .max(100)
      .refine((value) => !employee.city || value !== "", {
        message: "No puede dejar la ciudad vacía.",
      }),
    municipality: z
      .string()
      .trim()
      .max(100)
      .refine((value) => !employee.municipality || value !== "", {
        message: "No puede dejar el municipio vacío.",
      }),
    parish: z
      .string()
      .trim()
      .max(100)
      .refine((value) => !employee.parish || value !== "", {
        message: "No puede dejar la parroquia vacía.",
      }),
    personal_references: z
      .array(referenceItemSchema)
      .max(3, { message: "Puede registrar hasta 3 referencias personales." })
      .refine(
        (refs) => {
          const keptIds = new Set(
            refs.map((r) => r.id).filter((id): id is number => id != null),
          );
          for (const existingId of existingRefsById.keys()) {
            if (!keptIds.has(existingId)) return false;
          }
          return true;
        },
        {
          message:
            "No puede eliminar referencias personales ya registradas. Solo puede actualizar su teléfono y dirección.",
        },
      ),
  });
};

export type BasicDataValues = z.infer<ReturnType<typeof buildBasicDataSchema>>;

export const toBasicDataValues = (
  employee: BasicDataEmployeeSource,
): BasicDataValues => ({
  birth_date: employee.birth_date ?? "",
  blood_type: employee.blood_type ?? "",
  marital_status: employee.marital_status ?? "",
  rif_type: employee.rif_type ?? "V",
  rif: employee.rif ?? "",
  education_level: employee.education_level ?? "",
  email: employee.email ?? "",
  phone: toPhoneValue(employee.phone),
  address: employee.address ?? "",
  country: employee.country ?? "",
  state: employee.state ?? "",
  city: employee.city ?? "",
  municipality: employee.municipality ?? "",
  parish: employee.parish ?? "",
  personal_references: (employee.personal_references ?? []).map((ref) => ({
    id: ref.id ?? null,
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
});

const normalizeRefs = (refs: BasicDataValues["personal_references"]) =>
  refs.map((r) => ({
    id: r.id ?? null,
    first_name: r.first_name.trim().toUpperCase(),
    last_name: r.last_name.trim().toUpperCase(),
    relationship: r.relationship.trim().toUpperCase() || null,
    phone: r.phone.trim(),
    years_known: r.years_known.trim() ? Number(r.years_known.trim()) : null,
    address: r.address.trim() || null,
    parish: r.parish.trim().toUpperCase() || null,
    municipality: r.municipality.trim().toUpperCase() || null,
    city: r.city.trim().toUpperCase() || null,
    state: r.state.trim().toUpperCase() || null,
    country: r.country.trim().toUpperCase() || null,
  }));

export const diffBasicData = (
  employee: BasicDataEmployeeSource,
  values: BasicDataValues,
): UpdateMyEmployeeBasicDataPayload["data"] | null => {
  const initial = toBasicDataValues(employee);
  const diff: UpdateMyEmployeeBasicDataPayload["data"] = {};

  const upperFields = new Set([
    "blood_type",
    "marital_status",
    "rif_type",
    "education_level",
    "country",
    "state",
    "city",
    "municipality",
    "parish",
  ]);

  const scalarKeys = [
    "birth_date",
    "blood_type",
    "marital_status",
    "rif_type",
    "rif",
    "education_level",
    "email",
    "phone",
    "address",
    "country",
    "state",
    "city",
    "municipality",
    "parish",
  ] as const;

  for (const key of scalarKeys) {
    const rawNext = values[key].trim();
    const rawOrig = initial[key].trim();
    const next = upperFields.has(key) ? rawNext.toUpperCase() : rawNext;
    const orig = upperFields.has(key) ? rawOrig.toUpperCase() : rawOrig;

    if (next !== orig && next !== "") {
      diff[key] = next;
    }
  }

  // Si se ingresó o cambió el RIF y rif_type no cambió respecto al default "V", enviarlo también.
  if (diff.rif && !diff.rif_type) {
    diff.rif_type = (values.rif_type || "V").toUpperCase();
  }

  const nextRefs = normalizeRefs(values.personal_references);
  const origRefs = normalizeRefs(initial.personal_references);
  if (JSON.stringify(nextRefs) !== JSON.stringify(origRefs)) {
    diff.personal_references = nextRefs;
  }

  return Object.keys(diff).length > 0 ? diff : null;
};
