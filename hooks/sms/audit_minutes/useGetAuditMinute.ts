import axiosInstance from "@/lib/axios";
import type { AuditMinute } from "@/types/sms/audit-minute";
import { useQuery } from "@tanstack/react-query";

const fetchAuditMinute = async (
  company?: string,
  auditNumber?: string,
): Promise<AuditMinute> => {
  const { data } = await axiosInstance.get(
    `/${company}/sms/audits/${encodeURIComponent(auditNumber ?? "")}/minute`,
  );
  return data;
};

export const useGetAuditMinute = (
  company?: string,
  auditNumber?: string,
  enabled = true,
) => {
  return useQuery<AuditMinute>({
    queryKey: ["audit-minute", company, auditNumber],
    queryFn: () => fetchAuditMinute(company, auditNumber),
    staleTime: 1000 * 60 * 5,
    enabled: !!company && !!auditNumber && enabled,
    retry: false,
  });
};
