import axiosInstance from "@/lib/axios";
import type { Audit } from "@/types/sms/audit";
import { useQuery } from "@tanstack/react-query";

const fetchAudit = async (
  company?: string,
  id?: string | number,
): Promise<Audit> => {
  const { data } = await axiosInstance.get(`/${company}/sms/audits/${id}`);
  return data;
};

export const useGetAudit = (company?: string, id?: string | number) => {
  return useQuery<Audit>({
    queryKey: ["audit", company, String(id ?? "")],
    queryFn: () => fetchAudit(company, id),
    staleTime: 1000 * 60 * 5,
    enabled: !!company && id !== undefined && id !== "",
  });
};
