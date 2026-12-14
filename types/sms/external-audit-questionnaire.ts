/** Cuestionario de auditoría externa de SMS de aerolínea. */

import type { AuditMinuteSummary } from "@/types/sms/audit-minute";

/** Por ahora solo existe la auditoría externa. */
export type ExternalAuditQuestionnaireType = "EXTERNA";

/** Respuesta de cada cuestión. */
export type ExternalAuditQuestionnaireCompliance = "SI" | "NO";

/** Clasificación de los hallazgos. */
export type ExternalAuditQuestionnaireFindingKind =
  "POSITIVE" | "IMPROVEMENT" | "NONCONFORMITY";

export interface ExternalAuditQuestionnaireQuestion {
  id: number;
  external_audit_questionnaire_section_id: number;
  code: string;
  question: string;
  sort: number;
}

export interface ExternalAuditQuestionnaireSection {
  id: number;
  code: string;
  name: string;
  sort: number;
  questions: ExternalAuditQuestionnaireQuestion[];
}

/** Copia congelada de una cuestión dentro de un cuestionario. */
export interface ExternalAuditQuestionnaireAnswer {
  id: number;
  external_audit_questionnaire_id: number;
  external_audit_questionnaire_question_id: number | null;
  section_code: string;
  section_name: string;
  code: string;
  question: string;
  compliance: ExternalAuditQuestionnaireCompliance;
  observations: string | null;
  sort: number;
}

export interface ExternalAuditQuestionnaireFinding {
  id: number;
  external_audit_questionnaire_id: number;
  kind: ExternalAuditQuestionnaireFindingKind;
  description: string;
  sort: number;
}

/** Empleado que realizó la auditoría. */
export interface ExternalAuditQuestionnaireAuditor {
  id: number;
  first_name: string;
  middle_name?: string | null;
  last_name: string;
  second_last_name?: string | null;
}

export interface ExternalAuditQuestionnaire {
  id: number;
  number: string;
  audit_date: string;
  /** Empresa de la base maestra. */
  audited_company_id: number | null;
  audited_company_name: string;
  audited_company_responsible: string;
  evaluated_area: string;
  audit_type: ExternalAuditQuestionnaireType;
  /** Empleado auditor. */
  auditor_employee_id: number | null;
  /** Copia histórica del nombre del auditor. */
  auditor_name: string;
  auditor_employee?: ExternalAuditQuestionnaireAuditor | null;
  evaluation_criterion: string;
  document: string | null;
  library_document_id: number | null;
  library_folder_paths?: string[];
  registered_by: string | null;
  updated_by: string | null;
  answers: ExternalAuditQuestionnaireAnswer[];
  findings: ExternalAuditQuestionnaireFinding[];
  /** Acta formal del cuestionario, si ya fue emitida. */
  minute?: AuditMinuteSummary | null;
  created_at?: string;
  updated_at?: string;
}

export interface ExternalAuditQuestionnaireAnswerPayload {
  id?: number;
  external_audit_questionnaire_question_id?: number | null;
  compliance: ExternalAuditQuestionnaireCompliance;
  observations?: string | null;
}

export interface ExternalAuditQuestionnaireFindingPayload {
  kind: ExternalAuditQuestionnaireFindingKind;
  description: string;
}

export interface StoreExternalAuditQuestionnairePayload {
  number?: string;
  audit_date: string;
  audited_company_id: number;
  audited_company_responsible: string;
  evaluated_area: string;
  audit_type: ExternalAuditQuestionnaireType;
  auditor_employee_id: number;
  evaluation_criterion: string;
  answers: ExternalAuditQuestionnaireAnswerPayload[];
  findings?: ExternalAuditQuestionnaireFindingPayload[];
}

export type UpdateExternalAuditQuestionnairePayload =
  Partial<StoreExternalAuditQuestionnairePayload>;
