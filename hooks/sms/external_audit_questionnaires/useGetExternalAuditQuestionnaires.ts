import axiosInstance from "@/lib/axios";
import type { ExternalAuditQuestionnaire } from "@/types/sms/external-audit-questionnaire";
import { useQuery } from "@tanstack/react-query";

const fetchExternalAuditQuestionnaires = async (
  company?: string,
): Promise<ExternalAuditQuestionnaire[]> => {
  const { data } = await axiosInstance.get(
    `/${company}/sms/external-audit-questionnaires`,
  );
  return data;
};

export const useGetExternalAuditQuestionnaires = (company?: string) => {
  return useQuery<ExternalAuditQuestionnaire[]>({
    queryKey: ["external-audit-questionnaires", company],
    queryFn: () => fetchExternalAuditQuestionnaires(company),
    staleTime: 1000 * 60 * 5,
    enabled: !!company,
  });
};
