import axiosInstance from "@/lib/axios";
import type { ExternalAuditQuestionnaire } from "@/types/sms/external-audit-questionnaire";
import { useQuery } from "@tanstack/react-query";

const fetchExternalAuditQuestionnaire = async (
  company?: string,
  id?: string | number,
): Promise<ExternalAuditQuestionnaire> => {
  const { data } = await axiosInstance.get(
    `/${company}/sms/external-audit-questionnaires/${id}`,
  );
  return data;
};

export const useGetExternalAuditQuestionnaire = (
  company?: string,
  id?: string | number,
) => {
  return useQuery<ExternalAuditQuestionnaire>({
    queryKey: ["external-audit-questionnaire", company, String(id ?? "")],
    queryFn: () => fetchExternalAuditQuestionnaire(company, id),
    staleTime: 1000 * 60 * 5,
    enabled: !!company && id !== undefined && id !== "",
  });
};
