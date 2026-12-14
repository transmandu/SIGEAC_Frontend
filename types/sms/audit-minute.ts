/** Acta de auditoría externa de SMS. */

export type AuditMinuteMemberRole =
  "LEAD_AUDITOR" | "AUDITOR" | "OBSERVER" | "TECHNICAL_EXPERT";

export type AuditMinuteType = "INTERNA" | "EXTERNA";

export type AuditNonconformityCategory = "MAJOR" | "MINOR";

/** Datos mínimos del cuestionario que se muestran junto al acta. */
export interface AuditMinuteQuestionnaireSummary {
  id: number;
  number: string;
  audit_date: string;
  audited_company_id: number | null;
  audited_company_name: string;
  evaluated_area: string;
}

export interface AuditMinuteEmployee {
  id: number;
  first_name: string;
  middle_name?: string | null;
  last_name: string;
  second_last_name?: string | null;
  job_title?: { id: number; name: string } | null;
}

export interface AuditMinuteMember {
  id: number;
  audit_minute_id: number;
  role: AuditMinuteMemberRole;
  employee_id: number | null;
  name: string | null;
  sort: number;
  employee?: AuditMinuteEmployee | null;
}

export interface AuditMinuteFinding {
  id: number;
  audit_minute_id: number;
  description: string;
  sort: number;
}

export interface AuditMinuteNonconformity {
  id: number;
  audit_minute_id: number;
  description: string;
  category: AuditNonconformityCategory | null;
  sort: number;
}

export interface AuditMinuteObservation {
  id: number;
  audit_minute_id: number;
  description: string;
  sort: number;
}

/** Resumen que viaja dentro del cuestionario para saber si ya tiene acta. */
export interface AuditMinuteSummary {
  id: number;
  external_audit_questionnaire_id: number;
  control_number: string;
  elaboration_date?: string;
  place?: string;
}

export interface AuditMinute {
  id: number;
  external_audit_questionnaire_id: number;
  control_number: string;
  elaboration_date: string;
  audit_date: string;
  place: string;
  audited_company_id: number | null;
  audited_company_name: string;
  audit_type: AuditMinuteType;
  service: string | null;
  audited_area: string | null;
  organization_representative: string | null;
  findings_description: string | null;
  audited_responsible_employee_id: number | null;
  audited_responsible_employee?: AuditMinuteEmployee | null;
  description: string;
  objective: string;
  scope: string;
  criterion: string | null;
  conclusions: string;
  registered_by: string | null;
  updated_by: string | null;
  members: AuditMinuteMember[];
  findings: AuditMinuteFinding[];
  nonconformities: AuditMinuteNonconformity[];
  observations: AuditMinuteObservation[];
  questionnaire?: AuditMinuteQuestionnaireSummary;
}

export interface AuditMinuteMemberPayload {
  role: AuditMinuteMemberRole;
  employee_id?: number | null;
  name?: string | null;
}

export interface AuditMinuteFindingPayload {
  description: string;
}

export interface AuditMinuteNonconformityPayload {
  description: string;
  category?: AuditNonconformityCategory | null;
}

export interface AuditMinuteObservationPayload {
  description: string;
}

export interface StoreAuditMinutePayload {
  control_number?: string;
  elaboration_date: string;
  audit_date: string;
  place: string;
  audited_company_id: number;
  audit_type: AuditMinuteType;
  service?: string | null;
  audited_area: string;
  organization_representative: string;
  findings_description?: string | null;
  audited_responsible_employee_id: number;
  description: string;
  objective: string;
  scope: string;
  criterion?: string | null;
  conclusions: string;
  members: AuditMinuteMemberPayload[];
  findings?: AuditMinuteFindingPayload[];
  nonconformities?: AuditMinuteNonconformityPayload[];
  observations?: AuditMinuteObservationPayload[];
}

export type UpdateAuditMinutePayload = StoreAuditMinutePayload;
