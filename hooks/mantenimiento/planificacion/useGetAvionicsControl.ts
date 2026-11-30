import axios from "@/lib/axios";
import { AvionicsControl } from "@/types";
import { useQuery } from "@tanstack/react-query";

const fetchAvionicsControl = async (
  company: string | undefined,
  id: string | number | undefined,
): Promise<AvionicsControl> => {
  const { data } = await axios.get(`/${company}/avionics-controls/${id}`);
  return data;
};

export const useGetAvionicsControl = (
  company: string | undefined,
  id: string | number | undefined,
  // La edición pide `always`: solo arma el formulario con datos recién traídos,
  // y con el staleTime global una consulta fresca (venir del detalle) no se
  // vuelve a pedir, así que esperaría para siempre.
  options?: { refetchOnMount?: "always" },
) => {
  return useQuery<AvionicsControl, Error>({
    queryKey: ["avionics-control", company, id],
    queryFn: () => fetchAvionicsControl(company, id),
    enabled: !!company && !!id,
    refetchOnMount: options?.refetchOnMount,
  });
};
