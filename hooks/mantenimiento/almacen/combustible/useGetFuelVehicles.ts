import axiosInstance from "@/lib/axios";
import { FUEL_QUERY_KEYS, normalizeFuelVehicle } from "@/lib/fuel";
import { useCompanyStore } from "@/stores/CompanyStore";
import { FuelVehicle } from "@/types";
import { useQuery } from "@tanstack/react-query";

const fetchFuelVehicles = async (
  company: string,
  locationId: string,
): Promise<FuelVehicle[]> => {
  const { data } = await axiosInstance.get(
    `/${company}/${locationId}/fuel/vehicles`,
  );
  return Array.isArray(data) ? data.map(normalizeFuelVehicle) : [];
};

export const useGetFuelVehicles = (company?: string) => {
  const { selectedStation } = useCompanyStore();

  return useQuery<FuelVehicle[]>({
    queryKey: FUEL_QUERY_KEYS.vehicles(company, selectedStation),
    queryFn: () => fetchFuelVehicles(company!, selectedStation!),
    enabled: !!company && !!selectedStation,
  });
};
