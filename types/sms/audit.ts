/** Auditorías internas de SMS de aerolínea. */

import type { AuditMinuteSummary } from "@/types/sms/audit-minute";

/** Por ahora solo existe la auditoría interna. */
export type AuditType = "INTERNA";

/** Respuesta de cada cuestión. */
export type AuditCompliance = "SI" | "NO";

/** Clasificación de los hallazgos. */
export type AuditFindingKind = "POSITIVE" | "IMPROVEMENT" | "NONCONFORMITY";

export interface AuditQuestion {
  id: number;
  audit_section_id: number;
  code: string;
  question: string;
  sort: number;
}

export interface AuditSection {
  id: number;
  code: string;
  name: string;
  sort: number;
  questions: AuditQuestion[];
}

/** Copia congelada de una cuestión dentro de una auditoría. */
export interface AuditAnswer {
  id: number;
  audit_id: number;
  audit_question_id: number | null;
  section_code: string;
  section_name: string;
  code: string;
  question: string;
  compliance: AuditCompliance;
  observations: string | null;
  sort: number;
}

export interface AuditFinding {
  id: number;
  audit_id: number;
  kind: AuditFindingKind;
  description: string;
  sort: number;
}

export interface Audit {
  id: number;
  number: string;
  audit_date: string;
  audited_company_name: string;
  audited_company_responsible: string;
  evaluated_area: string;
  audit_type: AuditType;
  auditor_name: string;
  evaluation_criterion: string;
  document: string | null;
  library_document_id: number | null;
  library_folder_paths?: string[];
  registered_by: string | null;
  updated_by: string | null;
  answers: AuditAnswer[];
  findings: AuditFinding[];
  /** Acta formal de la auditoría, si ya fue emitida. */
  minute?: AuditMinuteSummary | null;
  created_at?: string;
  updated_at?: string;
}

export interface AuditAnswerPayload {
  id?: number;
  audit_question_id?: number | null;
  compliance: AuditCompliance;
  observations?: string | null;
}

export interface AuditFindingPayload {
  kind: AuditFindingKind;
  description: string;
}

export interface StoreAuditPayload {
  number?: string;
  audit_date: string;
  audited_company_name: string;
  audited_company_responsible: string;
  evaluated_area: string;
  audit_type: AuditType;
  auditor_name: string;
  evaluation_criterion: string;
  answers: AuditAnswerPayload[];
  findings?: AuditFindingPayload[];
}

export type UpdateAuditPayload = Partial<StoreAuditPayload>;
