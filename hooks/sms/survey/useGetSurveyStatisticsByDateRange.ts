import axiosInstance from "@/lib/axios";
import { useQuery } from "@tanstack/react-query";

export type SurveyQuestionStatistic = {
  question_id: number;
  question: string;
  question_type: "SINGLE" | "MULTIPLE";
  total_responses: number;
  answered_respondents: number;
  answers: Record<string, number>;
};

export type SurveyStatisticsByRange = {
  id: number;
  survey_number: string;
  title: string;
  type: "QUIZ" | "SURVEY";
  total_respondents: number;
  total_answers: number;
  selection_questions: number;
  statistics: SurveyQuestionStatistic[];
};

export type SurveyStatisticsByDateRangeResponse = {
  from: string;
  to: string;
  surveys: SurveyStatisticsByRange[];
};

type FetchSurveyStatisticsParams = {
  company?: string;
  locationId?: string;
  from: string;
  to: string;
};

const fetchSurveyStatisticsByDateRange = async ({
  company,
  locationId,
  from,
  to,
}: FetchSurveyStatisticsParams): Promise<SurveyStatisticsByDateRangeResponse> => {
  const { data } = await axiosInstance.get(
    `/${company}/${locationId}/sms/survey-statistics-by-date-range`,
    { params: { from, to } },
  );

  return data;
};

export const useGetSurveyStatisticsByDateRange = ({
  company,
  locationId,
  from,
  to,
  enabled,
}: FetchSurveyStatisticsParams & { enabled: boolean }) => {
  return useQuery<SurveyStatisticsByDateRangeResponse>({
    queryKey: [
      "survey-statistics-by-date-range",
      company,
      locationId,
      from,
      to,
    ],
    queryFn: () =>
      fetchSurveyStatisticsByDateRange({ company, locationId, from, to }),
    staleTime: 1000 * 60 * 5,
    enabled: enabled && !!company && !!locationId && !!from && !!to,
  });
};
