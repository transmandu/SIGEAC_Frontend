import axiosInstance, { PDF_GENERATION_TIMEOUT } from "@/lib/axios";
import { useMutation } from "@tanstack/react-query";

export type DownloadSurveyResponsesPdfVariables = {
  company: string;
  survey_number: string;
  /** Correo del respondiente anónimo. Sin `email` ni `user` se genera el consolidado. */
  email?: string;
  /** Usuario del respondiente autenticado. */
  user?: string;
};

const fetchSurveyResponsesPdf = async ({
  company,
  survey_number,
  email,
  user,
}: DownloadSurveyResponsesPdfVariables): Promise<Blob> => {
  const { data } = await axiosInstance.get(
    `/${company}/sms/survey-responses/${survey_number}/pdf`,
    {
      params: {
        ...(email ? { email } : {}),
        ...(user ? { user } : {}),
      },
      headers: { Accept: "application/pdf" },
      responseType: "blob",
      timeout: PDF_GENERATION_TIMEOUT,
    },
  );

  return data;
};

export const useDownloadSurveyResponsesPdf = () =>
  useMutation<Blob, Error, DownloadSurveyResponsesPdfVariables>({
    mutationFn: fetchSurveyResponsesPdf,
  });
