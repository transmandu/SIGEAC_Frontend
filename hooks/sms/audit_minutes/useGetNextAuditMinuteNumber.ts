import axiosInstance from "@/lib/axios";
import { useQuery } from "@tanstack/react-query";

interface NextAuditMinuteNumberResponse {
  number: string;
}

const fetchNextAuditMinuteNumber = async (
  company?: string,
  auditId?: string | number,
  auditDate?: string,
): Promise<NextAuditMinuteNumberResponse> => {
  const { data } = await axiosInstance.get(
    `/${company}/sms/audits/${auditId}/minute/next-number`,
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
  auditId?: string | number,
  auditDate?: string,
  enabled = true,
) => {
  return useQuery<NextAuditMinuteNumberResponse>({
    queryKey: [
      "next-audit-minute-number",
      company,
      String(auditId ?? ""),
      auditDate,
    ],
    queryFn: () => fetchNextAuditMinuteNumber(company, auditId, auditDate),
    staleTime: 0,
    enabled: !!company && auditId !== undefined && auditId !== "" && enabled,
  });
};
