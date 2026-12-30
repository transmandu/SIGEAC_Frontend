import axiosInstance from "@/lib/axios";
import { useQuery } from "@tanstack/react-query";
import axios from "@/lib/axios";

export interface BatchWithArticles {
  batch: {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    category: string;
    ata_code: string | null;
    brand: string | null;
    warehouse_name: string;
    warehouse_id: string;
    min_quantity: string;
    medition_unit: string;
  };

  articles: {
    id: number;
    part_number: string;
    alternative_part_number: string[] | null;
    is_pma?: boolean;
    oem_part_number?: string | null;
    pma_part_numbers?: string[] | null;
    description: string | null;
    serial: string | null;
    quantity: number;
    zone: string;
    condition: string;
    manufacturer: string | null;
    unit_secondary: string | null;
    status: string;
    cost: number | null;
    image: string | null;
    certificates: string[] | null;
    document_requirements?: {
      id: number;
      document_type: {
        id: number;
        name: string;
        regulation: string | null;
      } | null;
      documents: {
        id: number;
        file_path: string | null;
        file_url: string | null;
        is_physical: boolean;
      }[];
    }[];
    article_type: string | null;

    tool?: {
      id: number;
      serial: string;
      isSpecial: boolean;
      article_id: number;
    } | null;
    component?: {
      serial: string;
      hard_time: {
        hour_date: string;
        cycle_date: string;
        calendary_date: string;
      };
      shell_time: {
        expiration_date: string;
        fabrication_date: string;
      };
    } | null;
    consumable?: {
      id: number;
      is_managed: string;
      quantity: number;
      article_id: string;
      expiration_date: string | null;
      fabrication_date: string | null;
    } | null;
  }[];
}

const searchBatchesWithArticles = async ({
  location_id,
  company,
  part_number,
}: {
  location_id: number;
  company?: string;
  part_number: string;
}): Promise<BatchWithArticles[]> => {
  const { data } = await axios.get(
    `/${company}/${location_id}/search-articles-with-batch`,
    { params: { part_number } },
  );
  return data;
};

export const useSearchBatchesWithArticles = (
  company?: string,
  location_id?: string,
  part_number?: string,
) => {
  return useQuery<BatchWithArticles[], Error>({
    queryKey: [
      "search-batches-with-articles",
      company,
      location_id,
      part_number,
    ],
    queryFn: () =>
      searchBatchesWithArticles({
        location_id: Number(location_id!),
        company: company!,
        part_number: part_number!,
      }),
    enabled: !!company && !!location_id && !!part_number,
    staleTime: 5 * 60 * 1000,
  });
};
