import axiosInstance from "@/lib/axios";
import type { AuditSection } from "@/types/sms/audit";
import { useQuery } from "@tanstack/react-query";

const fetchAuditCriteria = async (
  company?: string,
): Promise<AuditSection[]> => {
  const { data } = await axiosInstance.get(`/${company}/sms/audit-criteria`);
  return data;
};

export const useGetAuditCriteria = (company?: string) => {
  return useQuery<AuditSection[]>({
    queryKey: ["audit-criteria", company],
    queryFn: () => fetchAuditCriteria(company),
    staleTime: 1000 * 60 * 10,
    enabled: !!company,
  });
};
