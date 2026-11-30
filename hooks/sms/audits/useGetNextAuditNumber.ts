import axiosInstance from "@/lib/axios";
import type { AuditType } from "@/types/sms/audit";
import { useQuery } from "@tanstack/react-query";

interface NextAuditNumberResponse {
  number: string;
}

const fetchNextAuditNumber = async (
  company?: string,
  auditDate?: string,
  auditType?: AuditType,
): Promise<NextAuditNumberResponse> => {
  const { data } = await axiosInstance.get(
    `/${company}/sms/audits/next-number`,
    {
      params: {
        audit_date: auditDate || undefined,
        audit_type: auditType || undefined,
      },
    },
  );
  return data;
};

export const useGetNextAuditNumber = (
  company?: string,
  auditDate?: string,
  auditType?: AuditType,
  enabled = true,
) => {
  return useQuery<NextAuditNumberResponse>({
    queryKey: ["next-audit-number", company, auditDate, auditType],
    queryFn: () => fetchNextAuditNumber(company, auditDate, auditType),
    staleTime: 0,
    enabled: !!company && enabled,
  });
};
