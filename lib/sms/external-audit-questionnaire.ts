import type {
  ExternalAuditQuestionnaireFindingKind,
  ExternalAuditQuestionnaireType,
} from "@/types/sms/external-audit-questionnaire";

export const EXTERNAL_AUDIT_QUESTIONNAIRE_TYPE_LABELS: Record<
  ExternalAuditQuestionnaireType,
  string
> = {
  EXTERNA: "Externa",
};

export const EXTERNAL_AUDIT_QUESTIONNAIRE_COMPLIANCE_LABELS = {
  SI: "Sí",
  NO: "No",
} as const;

/** Bloques en los que se agrupan los hallazgos, en el orden de la UI. */
export const EXTERNAL_AUDIT_QUESTIONNAIRE_FINDING_GROUPS: Array<{
  kind: ExternalAuditQuestionnaireFindingKind;
  title: string;
  hint: string;
  placeholder: string;
}> = [
  {
    kind: "POSITIVE",
    title: "Punto Positivo",
    hint: "Lo que se observó bien durante la auditoría externa.",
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

export const EXTERNAL_AUDIT_QUESTIONNAIRE_FINDING_LABELS: Record<
  ExternalAuditQuestionnaireFindingKind,
  string
> = {
  POSITIVE: "Punto Positivo",
  IMPROVEMENT: "Oportunidad de Mejora",
  NONCONFORMITY: "No conformidad",
};
