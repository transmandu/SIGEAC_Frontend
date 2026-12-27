import { useCursorListing } from "@/hooks/helpers/useCursorListing";
import { useCompanyStore } from "@/stores/CompanyStore";
import type { CompanyInventoryGeneralArticle } from "@/types/inventory";

export interface CompanyGeneralInventoryFilters {
  search?: string;
  description_col?: string;
  brand_model_col?: string;
  variant_type_col?: string;
  sort_by?: string;
  sort_dir?: "asc" | "desc";
}

/**
 * Consulta de generales de la compañía: existencia con su unidad, paginada
 * por cursor, con filtros de columna y ordenamiento resueltos en el servidor.
 */
export const useCompanyInventoryGeneralArticles = (
  filters?: string | CompanyGeneralInventoryFilters,
  enabled: boolean = true,
) => {
  const { selectedCompany, selectedStation } = useCompanyStore();

  const params: CompanyGeneralInventoryFilters =
    typeof filters === "string" ? { search: filters } : (filters ?? {});

  return useCursorListing<CompanyInventoryGeneralArticle>({
    queryKey: [
      "general-articles",
      selectedCompany?.slug,
      selectedStation,
      "company-inventory",
    ],
    url: `/${selectedCompany?.slug}/${selectedStation}/inventory/general-articles`,
    params: { ...params },
    enabled: enabled && !!selectedCompany && !!selectedStation,
    initialPageSize: 25,
  });
};
