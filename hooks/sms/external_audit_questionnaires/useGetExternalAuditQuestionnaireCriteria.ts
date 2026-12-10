import axiosInstance from "@/lib/axios";
import type { ExternalAuditQuestionnaireSection } from "@/types/sms/external-audit-questionnaire";
import { useQuery } from "@tanstack/react-query";

const fetchExternalAuditQuestionnaireCriteria = async (
  company?: string,
): Promise<ExternalAuditQuestionnaireSection[]> => {
  const { data } = await axiosInstance.get(
    `/${company}/sms/external-audit-questionnaires/criteria`,
  );
  return data;
};

export const useGetExternalAuditQuestionnaireCriteria = (company?: string) => {
  return useQuery<ExternalAuditQuestionnaireSection[]>({
    queryKey: ["external-audit-questionnaire-criteria", company],
    queryFn: () => fetchExternalAuditQuestionnaireCriteria(company),
    staleTime: 1000 * 60 * 10,
    enabled: !!company,
  });
};
