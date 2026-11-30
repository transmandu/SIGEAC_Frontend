import axiosInstance from "@/lib/axios";
import type { AuditMinute } from "@/types/sms/audit-minute";
import { useQuery } from "@tanstack/react-query";

const fetchAuditMinute = async (
  company?: string,
  auditId?: string | number,
): Promise<AuditMinute> => {
  const { data } = await axiosInstance.get(
    `/${company}/sms/audits/${auditId}/minute`,
  );
  return data;
};

export const useGetAuditMinute = (
  company?: string,
  auditId?: string | number,
  enabled = true,
) => {
  return useQuery<AuditMinute>({
    queryKey: ["audit-minute", company, String(auditId ?? "")],
    queryFn: () => fetchAuditMinute(company, auditId),
    staleTime: 1000 * 60 * 5,
    enabled: !!company && auditId !== undefined && auditId !== "" && enabled,
    retry: false,
  });
};
