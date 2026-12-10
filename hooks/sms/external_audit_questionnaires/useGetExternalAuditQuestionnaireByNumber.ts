import axiosInstance from "@/lib/axios";
import type { ExternalAuditQuestionnaire } from "@/types/sms/external-audit-questionnaire";
import { useQuery } from "@tanstack/react-query";

const fetchExternalAuditQuestionnaireByNumber = async (
  company?: string,
  questionnaireNumber?: string,
): Promise<ExternalAuditQuestionnaire> => {
  const { data } = await axiosInstance.get(
    `/${company}/sms/external-audit-questionnaires/by-number/${encodeURIComponent(questionnaireNumber ?? "")}`,
  );
  return data;
};

export const useGetExternalAuditQuestionnaireByNumber = (
  company?: string,
  questionnaireNumber?: string,
) => {
  return useQuery<ExternalAuditQuestionnaire>({
    queryKey: [
      "external-audit-questionnaire-by-number",
      company,
      questionnaireNumber,
    ],
    queryFn: () =>
      fetchExternalAuditQuestionnaireByNumber(company, questionnaireNumber),
    staleTime: 1000 * 60 * 5,
    enabled: !!company && !!questionnaireNumber,
  });
};
