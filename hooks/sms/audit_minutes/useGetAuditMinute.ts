import axiosInstance from "@/lib/axios";
import type { AuditMinute } from "@/types/sms/audit-minute";
import { useQuery } from "@tanstack/react-query";

const fetchAuditMinute = async (
  company?: string,
  questionnaireNumber?: string,
): Promise<AuditMinute> => {
  const { data } = await axiosInstance.get(
    `/${company}/sms/external-audit-questionnaires/${encodeURIComponent(questionnaireNumber ?? "")}/minute`,
  );
  return data;
};

export const useGetAuditMinute = (
  company?: string,
  questionnaireNumber?: string,
  enabled = true,
) => {
  return useQuery<AuditMinute>({
    queryKey: ["audit-minute", company, questionnaireNumber],
    queryFn: () => fetchAuditMinute(company, questionnaireNumber),
    staleTime: 1000 * 60 * 5,
    enabled: !!company && !!questionnaireNumber && enabled,
    retry: false,
  });
};
