import axiosInstance, { PDF_GENERATION_TIMEOUT } from "@/lib/axios";

export type SurveyResponsesPdfVariables = {
  company: string;
  survey_number: string;
  /** Correo del respondiente anónimo. Sin `email` ni `user` se genera el consolidado. */
  email?: string;
  /** Usuario del respondiente autenticado. */
  user?: string;
};

export const fetchSurveyResponsesPdf = async ({
  company,
  survey_number,
  email,
  user,
}: SurveyResponsesPdfVariables): Promise<Blob> => {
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

export const surveyResponsesPdfFileName = (
  surveyNumber: string,
  identifier?: string,
) => {
  const safeValue = (value: string) => value.replace(/[^a-zA-Z0-9._-]+/g, "_");

  return `${safeValue(
    `respuestas_${surveyNumber}${identifier ? `_${identifier}` : ""}`,
  )}.pdf`;
};

export const saveBlobAsFile = (blob: Blob, fileName: string) => {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;

  // Firefox ignora el click sobre un ancla que no está en el documento.
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  // Revocar en el mismo tick puede cancelar la descarga en algunos navegadores.
  setTimeout(() => URL.revokeObjectURL(url), 100);
};
