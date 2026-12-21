import axiosInstance from "@/lib/axios";
import { notifyError } from "@/lib/notify-error";
import { useCompanyStore } from "@/stores/CompanyStore";
import type {
  InventoryTag,
  InventoryTagColor,
  InventoryTagSummary,
} from "@/types/inventory/tags";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

export const inventoryTagsQueryKey = (
  company?: string | null,
  station?: string | number | null,
) => ["inventory-tags", company, station] as const;

export const useInventoryTags = (enabled: boolean = true) => {
  const { selectedCompany, selectedStation } = useCompanyStore();

  return useQuery<InventoryTag[]>({
    queryKey: inventoryTagsQueryKey(selectedCompany?.slug, selectedStation),
    queryFn: async () => {
      const { data } = await axiosInstance.get<{ data: InventoryTag[] }>(
        `/${selectedCompany?.slug}/${selectedStation}/inventory/tags`,
      );
      return data.data ?? [];
    },
    enabled: enabled && !!selectedCompany && !!selectedStation,
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });
};

export const useCreateInventoryTag = () => {
  const queryClient = useQueryClient();
  const { selectedCompany, selectedStation } = useCompanyStore();

  return useMutation({
    mutationFn: async (payload: {
      name: string;
      color: InventoryTagColor;
    }): Promise<InventoryTag> => {
      const { data } = await axiosInstance.post<{ data: InventoryTag }>(
        `/${selectedCompany?.slug}/${selectedStation}/inventory/tags`,
        payload,
      );
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: inventoryTagsQueryKey(selectedCompany?.slug, selectedStation),
      });
      toast.success("Etiqueta creada");
    },
    onError: (error) => {
      notifyError(error, { action: "crear la etiqueta" });
    },
  });
};

export const useUpdateInventoryTag = () => {
  const queryClient = useQueryClient();
  const { selectedCompany, selectedStation } = useCompanyStore();

  return useMutation({
    mutationFn: async ({
      id,
      ...payload
    }: {
      id: number;
      name: string;
      color: InventoryTagColor;
    }): Promise<InventoryTag> => {
      const { data } = await axiosInstance.patch<{ data: InventoryTag }>(
        `/${selectedCompany?.slug}/${selectedStation}/inventory/tags/${id}`,
        payload,
      );
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: inventoryTagsQueryKey(selectedCompany?.slug, selectedStation),
      });
      queryClient.invalidateQueries({ queryKey: ["warehouse-articles"] });
      queryClient.invalidateQueries({ queryKey: ["general-articles"] });
      toast.success("Etiqueta actualizada");
    },
    onError: (error) => {
      notifyError(error, { action: "actualizar la etiqueta" });
    },
  });
};

export const useDeleteInventoryTag = () => {
  const queryClient = useQueryClient();
  const { selectedCompany, selectedStation } = useCompanyStore();

  return useMutation({
    mutationFn: async (id: number) => {
      await axiosInstance.delete(
        `/${selectedCompany?.slug}/${selectedStation}/inventory/tags/${id}`,
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: inventoryTagsQueryKey(selectedCompany?.slug, selectedStation),
      });
      queryClient.invalidateQueries({ queryKey: ["warehouse-articles"] });
      queryClient.invalidateQueries({ queryKey: ["general-articles"] });
      toast.success("Etiqueta eliminada");
    },
    onError: (error) => {
      notifyError(error, { action: "eliminar la etiqueta" });
    },
  });
};

export type SyncInventoryTagsPayload =
  | { target_type: "article"; target_id: number; tag_ids: number[] }
  | { target_type: "general_article"; target_id: number; tag_ids: number[] }
  | { target_type: "part_number"; part_number: string; tag_ids: number[] };

export const useSyncInventoryTags = () => {
  const queryClient = useQueryClient();
  const { selectedCompany, selectedStation } = useCompanyStore();

  return useMutation({
    mutationFn: async (
      payload: SyncInventoryTagsPayload,
    ): Promise<InventoryTagSummary[]> => {
      const { data } = await axiosInstance.put<{ data: InventoryTagSummary[] }>(
        `/${selectedCompany?.slug}/${selectedStation}/inventory/tags/sync`,
        payload,
      );
      return data.data ?? [];
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: inventoryTagsQueryKey(selectedCompany?.slug, selectedStation),
      });
      if (variables.target_type === "general_article") {
        queryClient.invalidateQueries({ queryKey: ["general-articles"] });
      } else {
        queryClient.invalidateQueries({ queryKey: ["warehouse-articles"] });
      }
      toast.success("Etiquetas actualizadas");
    },
    onError: (error) => {
      notifyError(error, { action: "actualizar las etiquetas" });
    },
  });
};
