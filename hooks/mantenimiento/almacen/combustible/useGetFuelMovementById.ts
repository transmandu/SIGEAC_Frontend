import axiosInstance from "@/lib/axios";
import { FUEL_QUERY_KEYS, normalizeFuelMovement } from "@/lib/fuel";
import { useCompanyStore } from "@/stores/CompanyStore";
import { FuelMovement } from "@/types";
import { useQuery } from "@tanstack/react-query";

const fetchFuelMovementById = async (
  company: string,
  id: number,
): Promise<FuelMovement> => {
  const { data } = await axiosInstance.get(`/${company}/fuel/movements/${id}`);
  return normalizeFuelMovement(data);
};

export const useGetFuelMovementById = (
  company?: string,
  id?: number | null,
) => {
  const { selectedStation } = useCompanyStore();

  return useQuery<FuelMovement>({
    queryKey: FUEL_QUERY_KEYS.movement(company, selectedStation, id),
    queryFn: () => fetchFuelMovementById(company!, id!),
    enabled: !!company && !!selectedStation && !!id,
  });
};
