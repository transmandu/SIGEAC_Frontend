import type { AuditFindingKind, AuditType } from "@/types/sms/audit";

export const AUDIT_TYPE_LABELS: Record<AuditType, string> = {
  INTERNA: "Interna",
};

export const AUDIT_COMPLIANCE_LABELS = {
  SI: "Sí",
  NO: "No",
} as const;

/** Bloques en los que se agrupan los hallazgos, en el orden de la UI. */
export const AUDIT_FINDING_GROUPS: Array<{
  kind: AuditFindingKind;
  title: string;
  hint: string;
  placeholder: string;
}> = [
  {
    kind: "POSITIVE",
    title: "Punto Positivo",
    hint: "Lo que se observó bien durante la auditoría.",
    placeholder: "Describa el punto positivo",
  },
  {
    kind: "IMPROVEMENT",
    title: "Oportunidad de Mejora",
    hint: "Aspectos que pueden mejorar aunque no incumplan.",
    placeholder: "Describa la oportunidad de mejora",
  },
  {
    kind: "NONCONFORMITY",
    title: "No conformidad",
    hint: "Incumplimientos detectados frente al criterio evaluado.",
    placeholder: "Describa la no conformidad",
  },
];

export const AUDIT_FINDING_LABELS: Record<AuditFindingKind, string> = {
  POSITIVE: "Punto Positivo",
  IMPROVEMENT: "Oportunidad de Mejora",
  NONCONFORMITY: "No conformidad",
};
