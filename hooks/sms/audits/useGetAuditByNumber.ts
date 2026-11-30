import axiosInstance from "@/lib/axios";
import type { Audit } from "@/types/sms/audit";
import { useQuery } from "@tanstack/react-query";

const fetchAuditByNumber = async (
  company?: string,
  auditNumber?: string,
): Promise<Audit> => {
  const { data } = await axiosInstance.get(
    `/${company}/sms/audits/by-number/${encodeURIComponent(auditNumber ?? "")}`,
  );
  return data;
};

export const useGetAuditByNumber = (company?: string, auditNumber?: string) => {
  return useQuery<Audit>({
    queryKey: ["audit-by-number", company, auditNumber],
    queryFn: () => fetchAuditByNumber(company, auditNumber),
    staleTime: 1000 * 60 * 5,
    enabled: !!company && !!auditNumber,
  });
};
