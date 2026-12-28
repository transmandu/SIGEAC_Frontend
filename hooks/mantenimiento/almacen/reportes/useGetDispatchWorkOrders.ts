"use client";

import axiosInstance from "@/lib/axios";
import { useCompanyStore } from "@/stores/CompanyStore";
import { useQuery } from "@tanstack/react-query";

interface DispatchWorkOrder {
  id: number;
  work_order: string;
  work_order_id: number | null;
  aircraft_id: number | null;
}

export const useGetDispatchWorkOrders = (company?: string) => {
  const { selectedStation } = useCompanyStore();

  return useQuery<DispatchWorkOrder[]>({
    queryKey: ["dispatch-work-orders", company, selectedStation],
    queryFn: async () => {
      const { data } = await axiosInstance.get(
        `/${company}/dispatch-work-orders`,
        { params: { location_id: selectedStation } },
      );
      return data;
    },
    enabled: !!company && !!selectedStation,
  });
};
