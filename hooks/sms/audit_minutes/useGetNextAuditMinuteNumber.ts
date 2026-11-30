import axiosInstance from "@/lib/axios";
import { useQuery } from "@tanstack/react-query";

interface NextAuditMinuteNumberResponse {
  number: string;
}

const fetchNextAuditMinuteNumber = async (
  company?: string,
  auditNumber?: string,
  auditDate?: string,
): Promise<NextAuditMinuteNumberResponse> => {
  const { data } = await axiosInstance.get(
    `/${company}/sms/audits/${encodeURIComponent(auditNumber ?? "")}/minute/next-number`,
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
  auditNumber?: string,
  auditDate?: string,
  enabled = true,
) => {
  return useQuery<NextAuditMinuteNumberResponse>({
    queryKey: ["next-audit-minute-number", company, auditNumber, auditDate],
    queryFn: () => fetchNextAuditMinuteNumber(company, auditNumber, auditDate),
    staleTime: 0,
    enabled: !!company && !!auditNumber && enabled,
  });
};
