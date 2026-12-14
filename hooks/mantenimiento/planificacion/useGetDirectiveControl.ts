import axios from "@/lib/axios";
import { DirectiveControl } from "@/types";
import { useQuery } from "@tanstack/react-query";

const fetchDirectiveControl = async (
  company: string | undefined,
  id: string | number | undefined,
): Promise<DirectiveControl> => {
  const { data } = await axios.get(`/${company}/directive-controls/${id}`);
  return data;
};

export const useGetDirectiveControl = (
  company: string | undefined,
  id: string | number | undefined,
  // La edición pide `always`: solo arma el formulario con datos recién traídos,
  // y con el staleTime global una consulta fresca (venir del detalle) no se
  // vuelve a pedir, así que esperaría para siempre.
  options?: { refetchOnMount?: "always" },
) => {
  return useQuery<DirectiveControl, Error>({
    queryKey: ["directive-control", company, id],
    queryFn: () => fetchDirectiveControl(company, id),
    enabled: !!company && !!id,
    refetchOnMount: options?.refetchOnMount,
  });
};
