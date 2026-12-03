import axiosInstance from "@/lib/axios";
import { GeneralStats } from "@/types";
import { useQuery } from "@tanstack/react-query";

const fetchReportStatusStatsByYear = async (
  from: string,
  to: string,
  company?: string,
) => {
  const { data } = await axiosInstance.get(
    `/${company}/sms/report-status-stats-by-year?from=${from}&to=${to}`,
  );
  return data;
};

export const useGetReportStatusStatsByYear = (
  from: string,
  to: string,
  company?: string,
) => {
  return useQuery<GeneralStats>({
    queryKey: ["report-status-stats-by-year", company, from, to],
    queryFn: () => fetchReportStatusStatsByYear(from, to, company),
    staleTime: 1000 * 60 * 5,
    enabled: !!company && !!from && !!to,
  });
};
