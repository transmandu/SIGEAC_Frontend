import axios from "@/lib/axios";
import { ComponentControl } from "@/types";
import { useQuery } from "@tanstack/react-query";

const fetchComponentControl = async (
  company: string | undefined,
  id: string | number | undefined,
): Promise<ComponentControl> => {
  const { data } = await axios.get(`/${company}/component-controls/${id}`);
  return data;
};

export const useGetComponentControl = (
  company: string | undefined,
  id: string | number | undefined,
  // La edición pide `always`: solo arma el formulario con datos recién traídos,
  // y con el staleTime global una consulta fresca (venir del detalle) no se
  // vuelve a pedir, así que esperaría para siempre.
  options?: { refetchOnMount?: "always" },
) => {
  return useQuery<ComponentControl, Error>({
    queryKey: ["component-control", company, id],
    queryFn: () => fetchComponentControl(company, id),
    enabled: !!company && !!id,
    refetchOnMount: options?.refetchOnMount,
  });
};
