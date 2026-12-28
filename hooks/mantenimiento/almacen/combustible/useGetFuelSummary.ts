import axiosInstance from "@/lib/axios";
import { FUEL_QUERY_KEYS, normalizeFuelSummary } from "@/lib/fuel";
import { useCompanyStore } from "@/stores/CompanyStore";
import { FuelSummary } from "@/types";
import { useQuery } from "@tanstack/react-query";

const fetchFuelSummary = async (
  company: string,
  locationId: string,
): Promise<FuelSummary> => {
  const { data } = await axiosInstance.get(
    `/${company}/${locationId}/fuel/summary`,
  );
  return normalizeFuelSummary(data);
};

export const useGetFuelSummary = (company?: string) => {
  const { selectedStation } = useCompanyStore();

  return useQuery<FuelSummary>({
    queryKey: FUEL_QUERY_KEYS.summary(company, selectedStation),
    queryFn: () => fetchFuelSummary(company!, selectedStation!),
    enabled: !!company && !!selectedStation,
  });
};
