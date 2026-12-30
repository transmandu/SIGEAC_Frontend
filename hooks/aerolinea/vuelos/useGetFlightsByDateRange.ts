"use client";

import axiosInstance from "@/lib/axios";
import { FlightDay } from "@/types";
import { useQuery } from "@tanstack/react-query";

interface DateRange {
  first_date: string;
  second_date: string;
}

const fetchFlightsByDateRange = async (
  company?: string,
  acronym?: string,
  dateRange?: DateRange | null,
): Promise<FlightDay[]> => {
  const { data } = await axiosInstance.get(
    `/${company}/flights-by-date-range/${acronym}`,
    {
      params: {
        first_date: dateRange?.first_date,
        second_date: dateRange?.second_date,
      },
    },
  );

  return data;
};

// Sin rango de fechas devuelve todo el histórico.
export const useGetFlightsByDateRange = (
  company?: string,
  acronym?: string,
  dateRange?: DateRange | null,
  enabled = true,
) => {
  return useQuery<FlightDay[], Error>({
    queryKey: ["flights-by-date-range", company, acronym, dateRange],
    queryFn: () => fetchFlightsByDateRange(company, acronym, dateRange ?? null),
    refetchOnWindowFocus: false,
    enabled: enabled && !!company && !!acronym,
  });
};
