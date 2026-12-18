import axiosInstance from "@/lib/axios";
import { notifyError } from "@/lib/notify-error";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

export const useCreateRequisitionObservation = () => {
  const queryClient = useQueryClient();

  const createObservation = useMutation({
    mutationFn: async ({
      company,
      requisitionId,
      observation,
    }: {
      company: string;
      requisitionId: number;
      observation: string;
    }) => {
      const { data } = await axiosInstance.post(
        `/${company}/requisition-orders/${requisitionId}/observations`,
        { observation },
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["requisition-observations"] });
      queryClient.invalidateQueries({ queryKey: ["requisition-order"] });
      queryClient.invalidateQueries({ queryKey: ["requisitions-orders"] });
      toast.success("Observación registrada", {
        description:
          "La observación quedó guardada en el historial de la solicitud.",
      });
    },
    onError: (error) => {
      notifyError(error, { action: "registrar la observación" });
    },
  });

  return { createObservation };
};
