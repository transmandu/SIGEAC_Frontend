import axiosInstance from "@/lib/axios";
import type { CompanySettings } from "@/hooks/general/useCompanySettings";
import { useCompanyStore } from "@/stores/CompanyStore";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { notifyError } from "@/lib/notify-error";

type UpdateCompanySettingsPayload = {
  quarantine_legal_days?: number;
  timezone?: string;
  alert_advance_months?: number;
  library_admin_user_ids?: number[];
  library_max_storage_gb?: number;
  library_max_video_mb?: number;
};

export const useUpdateCompanySettings = () => {
  const { selectedCompany } = useCompanyStore();
  const queryClient = useQueryClient();

  const mutation = useMutation<
    CompanySettings,
    Error,
    UpdateCompanySettingsPayload
  >({
    mutationKey: ["update-company-settings"],

    mutationFn: async (payload) => {
      if (!selectedCompany?.slug) {
        throw new Error("Company no seleccionada");
      }

      const { data } = await axiosInstance.patch(
        `/${selectedCompany.slug}/company-settings`,
        payload,
      );

      return data;
    },

    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["company-settings"] });
      // El plazo cambia el vencimiento que muestran las vistas de cuarentena.
      queryClient.invalidateQueries({ queryKey: ["quarantine-articles"] });

      // La zona reescribe CUALQUIER fecha en pantalla, no solo un módulo: se
      // refresca todo para que no queden vistas cacheadas con la zona vieja.
      if (variables.timezone) {
        queryClient.invalidateQueries();
      }

      // La anticipación decide qué ítems de Planificación alertan: las tarjetas
      // de alerta y los listados de los controles se calculan en el backend.
      if (variables.alert_advance_months !== undefined) {
        queryClient.invalidateQueries();
      }

      if (variables.library_admin_user_ids !== undefined) {
        queryClient.invalidateQueries({ queryKey: ["library-documents"] });
        queryClient.invalidateQueries({
          queryKey: ["library-document-shares"],
        });
        queryClient.invalidateQueries({ queryKey: ["library-folder-shares"] });
        queryClient.invalidateQueries({ queryKey: ["library-share-requests"] });
      }

      if (
        variables.library_max_storage_gb !== undefined ||
        variables.library_max_video_mb !== undefined
      ) {
        queryClient.invalidateQueries({ queryKey: ["library-storage-stats"] });
      }

      toast.success("¡Parámetros actualizados!", {
        description: "Los cambios ya aplican en todo el sistema.",
      });
    },

    onError: (error) => {
      notifyError(error, { action: "actualizar los parámetros" });
    },
  });

  return { updateCompanySettings: mutation };
};
