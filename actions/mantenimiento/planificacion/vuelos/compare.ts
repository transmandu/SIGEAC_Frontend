import axiosInstance from "@/lib/axios";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { invalidateFlightData } from "./actions";

export type FlightLogDiscrepancyStatus =
  | "MISSING_IN_SYSTEM"
  | "ONLY_IN_SYSTEM"
  | "MISMATCH";

export interface FlightLogSystemFlight {
  id: number;
  flight_number: string | null;
  origin: string | null;
  destination: string | null;
  flight_hours: number;
  flight_cycles: number;
}

export interface FlightLogCompareDiscrepancy {
  date: string;
  status: FlightLogDiscrepancyStatus;
  excel_hours: number;
  excel_cycles: number;
  excel_rows_count: number;
  system_hours: number;
  system_cycles: number;
  system_flights_count: number;
  diff_hours: number;
  diff_cycles: number;
  can_auto_fix: boolean;
  auto_fix_reason: string | null;
  system_flights: FlightLogSystemFlight[];
}

export interface FlightLogCompareReport {
  matches: boolean;
  aircraft: {
    id: number;
    acronym: string;
    flight_hours: number;
    flight_cycles: number;
  };
  range: { from: string; to: string };
  summary: {
    total_dates_compared: number;
    matched_dates: number;
    discrepancies_count: number;
    auto_fixable_count: number;
    manual_review_count: number;
    excel_total_hours: number;
    excel_total_cycles: number;
    system_total_hours: number;
    system_total_cycles: number;
    diff_total_hours: number;
    diff_total_cycles: number;
  };
  discrepancies: FlightLogCompareDiscrepancy[];
  file_stats: {
    rows_read?: number;
    skipped_blank?: number;
    skipped_zero?: number;
    warnings?: string[];
  };
}

export interface CompareFlightLogParams {
  company: string;
  acronym: string;
  file: File;
}

export interface FixFlightLogParams extends CompareFlightLogParams {
  dates: string[];
  editReason?: string;
}

export interface FixFlightLogResponse {
  message: string;
  fixed_count: number;
  fixed_dates: string[];
  delta_hours: number;
  delta_cycles: number;
  report: FlightLogCompareReport;
}

export const useCompareFlightLog = () => {
  const mutation = useMutation({
    mutationFn: async ({ company, acronym, file }: CompareFlightLogParams) => {
      const body = new FormData();
      body.append("file", file);
      body.append("acronym", acronym);

      const { data } = await axiosInstance.post<{
        message: string;
        report: FlightLogCompareReport;
      }>(`/${company}/flight-hours-compare`, body, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      return data;
    },
  });

  return { compareFlightLog: mutation };
};

export const useFixFlightLog = () => {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async ({
      company,
      acronym,
      file,
      dates,
      editReason,
    }: FixFlightLogParams) => {
      const body = new FormData();
      body.append("file", file);
      body.append("acronym", acronym);
      dates.forEach((date) => body.append("dates[]", date));
      if (editReason?.trim()) {
        body.append("edit_reason", editReason.trim());
      }

      const { data } = await axiosInstance.post<FixFlightLogResponse>(
        `/${company}/flight-hours-compare/fix`,
        body,
        {
          headers: { "Content-Type": "multipart/form-data" },
        },
      );

      return data;
    },
    onSuccess: (data) => {
      if (data.fixed_count > 0) {
        invalidateFlightData(queryClient);
      }
    },
  });

  return { fixFlightLog: mutation };
};
