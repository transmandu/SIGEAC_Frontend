import type {
  AuditMinuteMemberRole,
  AuditMinuteType,
  AuditNonconformityCategory,
} from "@/types/sms/audit-minute";

export const AUDIT_MINUTE_TYPE_LABELS: Record<AuditMinuteType, string> = {
  INTERNA: "INTERNA",
  EXTERNA: "EXTERNA",
};

export const AUDIT_MINUTE_ROLE_LABELS: Record<AuditMinuteMemberRole, string> = {
  LEAD_AUDITOR: "Auditor líder",
  AUDITOR: "Auditor",
  OBSERVER: "Observador",
  TECHNICAL_EXPERT: "Experto técnico",
};

export const AUDIT_MINUTE_ROLE_ORDER: AuditMinuteMemberRole[] = [
  "LEAD_AUDITOR",
  "AUDITOR",
  "OBSERVER",
  "TECHNICAL_EXPERT",
];

export const AUDIT_NONCONFORMITY_CATEGORY_LABELS: Record<
  AuditNonconformityCategory,
  string
> = {
  MAJOR: "Mayor",
  MINOR: "Menor",
};
