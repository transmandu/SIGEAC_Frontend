import axios from "@/lib/axios";
import { FlightDay } from "@/types";
import { useQuery } from "@tanstack/react-query";

const fetchFlightControl = async (
  company: string | undefined,
  aircraftId: string | undefined,
): Promise<FlightDay[]> => {
  const { data } = await axios.get(`/${company}/flight-control`, {
    params: { aircraft_id: aircraftId },
  });
  return data;
};

/**
 * Días de vuelo de una aeronave (con sus piernas individuales). Se piden por
 * aeronave y no todos de una vez: el histórico de la empresa crece sin límite.
 */
export const useGetFlightControl = (
  company: string | undefined,
  aircraftId: string | undefined,
) => {
  return useQuery<FlightDay[], Error>({
    queryKey: ["flight-control", company, aircraftId],
    queryFn: () => fetchFlightControl(company, aircraftId),
    enabled: !!company && !!aircraftId,
  });
};
