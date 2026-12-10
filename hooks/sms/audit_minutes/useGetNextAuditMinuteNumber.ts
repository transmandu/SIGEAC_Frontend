import axiosInstance from "@/lib/axios";
import { useQuery } from "@tanstack/react-query";

interface NextAuditMinuteNumberResponse {
  number: string;
}

const fetchNextAuditMinuteNumber = async (
  company?: string,
  questionnaireNumber?: string,
  auditDate?: string,
): Promise<NextAuditMinuteNumberResponse> => {
  const { data } = await axiosInstance.get(
    `/${company}/sms/external-audit-questionnaires/${encodeURIComponent(questionnaireNumber ?? "")}/minute/next-number`,
    {
      params: {
        audit_date: auditDate || undefined,
      },
    },
  );
  return data;
};

export const useGetNextAuditMinuteNumber = (
  company?: string,
  questionnaireNumber?: string,
  auditDate?: string,
  enabled = true,
) => {
  return useQuery<NextAuditMinuteNumberResponse>({
    queryKey: [
      "next-audit-minute-number",
      company,
      questionnaireNumber,
      auditDate,
    ],
    queryFn: () =>
      fetchNextAuditMinuteNumber(company, questionnaireNumber, auditDate),
    staleTime: 0,
    enabled: !!company && !!questionnaireNumber && enabled,
  });
};
