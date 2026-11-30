import axiosInstance from "@/lib/axios";
import type { Audit } from "@/types/sms/audit";
import { useQuery } from "@tanstack/react-query";

const fetchAudits = async (company?: string): Promise<Audit[]> => {
  const { data } = await axiosInstance.get(`/${company}/sms/audits`);
  return data;
};

export const useGetAudits = (company?: string) => {
  return useQuery<Audit[]>({
    queryKey: ["audits", company],
    queryFn: () => fetchAudits(company),
    staleTime: 1000 * 60 * 5,
    enabled: !!company,
  });
};
