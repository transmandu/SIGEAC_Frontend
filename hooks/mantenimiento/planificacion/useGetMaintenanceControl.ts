import axios from "@/lib/axios";
import { MaintenanceControl } from "@/types";
import { useQuery } from "@tanstack/react-query";

const fetchMaintenanceControl = async (
  company: string | undefined,
  id: string | number,
): Promise<MaintenanceControl> => {
  const { data } = await axios.get(`/${company}/maintenance-controls/${id}`);
  return data;
};

export const useGetMaintenanceControl = (
  company: string | undefined,
  id: string | number | undefined,
  // La edición pide `always`: solo arma el formulario con datos recién traídos,
  // y con el staleTime global una consulta fresca (venir del detalle) no se
  // vuelve a pedir, así que esperaría para siempre.
  options?: { refetchOnMount?: "always" },
) => {
  return useQuery<MaintenanceControl, Error>({
    queryKey: ["maintenance-controls", company, id],
    queryFn: () => fetchMaintenanceControl(company, id as string | number),
    enabled: !!company && !!id,
    refetchOnMount: options?.refetchOnMount,
  });
};
