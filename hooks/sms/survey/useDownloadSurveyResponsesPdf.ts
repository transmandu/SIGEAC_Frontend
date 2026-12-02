import { useMutation } from "@tanstack/react-query";

import {
  fetchSurveyResponsesPdf,
  type SurveyResponsesPdfVariables,
} from "@/lib/survey-responses-pdf";

export const useDownloadSurveyResponsesPdf = () =>
  useMutation<Blob, Error, SurveyResponsesPdfVariables>({
    mutationFn: fetchSurveyResponsesPdf,
  });
