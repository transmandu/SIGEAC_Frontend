import axiosInstance from "@/lib/axios";
import { useQuery } from "@tanstack/react-query";

export interface AuditCorporateUnit {
  id: number;
  name: string;
  acronym: string | null;
}

const fetchAuditCorporateUnits = async (
  company?: string,
): Promise<AuditCorporateUnit[]> => {
  const { data } = await axiosInstance.get(
    `/${company}/sms/audit-corporate-units`,
  );
  return data;
};

export const useGetAuditCorporateUnits = (company?: string, enabled = true) => {
  return useQuery<AuditCorporateUnit[]>({
    queryKey: ["audit-corporate-units", company],
    queryFn: () => fetchAuditCorporateUnits(company),
    staleTime: 1000 * 60 * 5,
    enabled: !!company && enabled,
  });
};
