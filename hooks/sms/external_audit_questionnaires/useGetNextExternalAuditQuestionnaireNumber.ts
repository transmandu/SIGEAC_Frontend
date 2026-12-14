import axiosInstance from "@/lib/axios";
import type { ExternalAuditQuestionnaireType } from "@/types/sms/external-audit-questionnaire";
import { useQuery } from "@tanstack/react-query";

interface NextExternalAuditQuestionnaireNumberResponse {
  number: string;
}

const fetchNextExternalAuditQuestionnaireNumber = async (
  company?: string,
  auditDate?: string,
  auditType?: ExternalAuditQuestionnaireType,
): Promise<NextExternalAuditQuestionnaireNumberResponse> => {
  const { data } = await axiosInstance.get(
    `/${company}/sms/external-audit-questionnaires/next-number`,
    {
      params: {
        audit_date: auditDate || undefined,
        audit_type: auditType || undefined,
      },
    },
  );
  return data;
};

export const useGetNextExternalAuditQuestionnaireNumber = (
  company?: string,
  auditDate?: string,
  auditType?: ExternalAuditQuestionnaireType,
  enabled = true,
) => {
  return useQuery<NextExternalAuditQuestionnaireNumberResponse>({
    queryKey: [
      "next-external-audit-questionnaire-number",
      company,
      auditDate,
      auditType,
    ],
    queryFn: () =>
      fetchNextExternalAuditQuestionnaireNumber(company, auditDate, auditType),
    staleTime: 0,
    enabled: !!company && enabled,
  });
};
