/** Acta de auditoría externa de SMS. */

export type AuditMinuteMemberRole =
  "LEAD_AUDITOR" | "AUDITOR" | "OBSERVER" | "TECHNICAL_EXPERT";

export type AuditNonconformityCategory = "MAJOR" | "MINOR";

/** Datos mínimos del cuestionario que se muestran junto al acta. */
export interface AuditMinuteQuestionnaireSummary {
  id: number;
  number: string;
  audit_date: string;
  audited_company_name: string;
  evaluated_area: string;
}

export interface AuditMinuteEmployee {
  id: number;
  first_name: string;
  middle_name?: string | null;
  last_name: string;
  second_last_name?: string | null;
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
  audited_company_name: string;
  audited_responsible_employee_id: number | null;
  audited_responsible_name: string;
  audited_responsible_position: string;
  description: string;
  objective: string;
  scope: string;
  criterion: string;
  conclusions: string;
  registered_by: string | null;
  updated_by: string | null;
  members: AuditMinuteMember[];
  nonconformities: AuditMinuteNonconformity[];
  observations: AuditMinuteObservation[];
  questionnaire?: AuditMinuteQuestionnaireSummary;
}

export interface AuditMinuteMemberPayload {
  role: AuditMinuteMemberRole;
  employee_id?: number | null;
  name?: string | null;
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
  audited_company_name: string;
  audited_responsible_employee_id?: number | null;
  audited_responsible_name: string;
  audited_responsible_position: string;
  description: string;
  objective: string;
  scope: string;
  criterion: string;
  conclusions: string;
  members: AuditMinuteMemberPayload[];
  nonconformities?: AuditMinuteNonconformityPayload[];
  observations?: AuditMinuteObservationPayload[];
}

export type UpdateAuditMinutePayload = StoreAuditMinutePayload;
