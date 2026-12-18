import axios from "@/lib/axios";
import { useQuery } from "@tanstack/react-query";

export interface RequisitionObservationEntry {
  id: number;
  status: string;
  observation: string;
  registered_by: string;
  registered_by_username: string;
  created_at: string | null;
}

export interface RequisitionObservationsResponse {
  requisition_id: number;
  order_number: string;
  current_status: string;
  data: RequisitionObservationEntry[];
}

export const useGetRequisitionObservations = ({
  company,
  requisitionId,
  orderNumber,
  sourceCompany,
  enabled = true,
}: {
  company: string | undefined;
  requisitionId?: number;
  orderNumber?: string;
  sourceCompany?: string | null;
  enabled?: boolean;
}) => {
  const isExternal = Boolean(sourceCompany && sourceCompany !== company);

  return useQuery<RequisitionObservationsResponse, Error>({
    queryKey: [
      "requisition-observations",
      company,
      isExternal ? sourceCompany : null,
      isExternal ? orderNumber : requisitionId,
    ],
    queryFn: async () => {
      if (isExternal && sourceCompany && orderNumber) {
        const { data } = await axios.get<RequisitionObservationsResponse>(
          `/${company}/my-requisition-orders/external/${encodeURIComponent(sourceCompany)}/${encodeURIComponent(orderNumber)}/observations`,
        );
        return data;
      }

      const { data } = await axios.get<RequisitionObservationsResponse>(
        `/${company}/requisition-orders/${requisitionId}/observations`,
      );
      return data;
    },
    enabled:
      enabled &&
      !!company &&
      (isExternal ? !!sourceCompany && !!orderNumber : !!requisitionId),
  });
};
