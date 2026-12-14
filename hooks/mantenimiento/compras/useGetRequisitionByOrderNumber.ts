import axios from "@/lib/axios";
import { useQuery } from "@tanstack/react-query";
import type { RequisitionByOrderNumber } from "@/types/purchase";

export interface RequisitionDetailResult extends RequisitionByOrderNumber {
  is_external_agreement?: boolean;
  read_only?: boolean;
  source_company?: {
    slug: string;
    name: string;
  };
}

const fetchRequisitionByOrderNumber = async ({
  company,
  order_number,
  sourceCompany,
}: {
  company: string | undefined;
  order_number: string;
  sourceCompany?: string | null;
}): Promise<RequisitionDetailResult> => {
  if (sourceCompany && sourceCompany !== company) {
    const { data } = await axios.get(
      `/${company}/my-requisition-orders/external/${encodeURIComponent(sourceCompany)}/${encodeURIComponent(order_number)}`,
    );
    return {
      ...data.data[0],
      is_external_agreement: data.is_external_agreement,
      read_only: data.read_only,
      source_company: data.source_company,
    };
  }

  const { data } = await axios.get(
    `/${company}/show-requisition-order/${order_number}`,
  );
  return data[0];
};

export const useGetRequisitionByOrderNumber = ({
  company,
  order_number,
  sourceCompany,
}: {
  company: string | undefined;
  order_number: string;
  sourceCompany?: string | null;
}) => {
  return useQuery<RequisitionDetailResult, Error>({
    queryKey: [
      "requisition-order",
      company,
      order_number,
      sourceCompany ?? null,
    ],
    queryFn: () =>
      fetchRequisitionByOrderNumber({ company, order_number, sourceCompany }),
    enabled: !!company && !!order_number,
    // Las mutaciones invalidan por prefijo ['requisition-order'], así que
    // la caché solo evita refetches al navegar de ida y vuelta.
    staleTime: 1000 * 60 * 2,
  });
};

export type { RequisitionByOrderNumber };
