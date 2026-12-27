"use client";

import { useQuery } from "@tanstack/react-query";

import axiosInstance from "@/lib/axios";
import type {
  AeronauticalArticleFicha,
  AeronauticalPurchaseTrail,
  GeneralArticleFicha,
  GeneralArticlePurchaseTrail,
} from "@/app/[company]/general/inventario_articulos/_lib/inventory-types";

/**
 * Hooks de consulta de solo lectura para las fichas técnicas e hilos de compras
 * del inventario (aeronáutico y general).
 *
 * Las claves cuelgan de los prefijos canónicos de dominio (`warehouse-articles`
 * y `general-articles`) para que toda mutación existente de Almacén/Compras,
 * las notificaciones WebSocket (`notification-invalidation.ts`) y la
 * sincronización entre pestañas (`cross-tab-sync.ts`) invaliden fichas e hilos
 * automáticamente al mínimo cambio.
 */
export function useAeronauticalArticleFicha(
  articleId: number | null,
  company: string | undefined,
  enabled = true,
) {
  return useQuery<AeronauticalArticleFicha>({
    queryKey: ["warehouse-articles", "ficha", company, articleId],
    queryFn: async () => {
      const { data } = await axiosInstance.get(
        `/${company}/article/${articleId}`,
      );
      return data;
    },
    enabled: Boolean(enabled && company && articleId),
    staleTime: 60_000,
  });
}

export function useGeneralArticleFicha(
  articleId: number | null,
  company: string | undefined,
  enabled = true,
) {
  return useQuery<GeneralArticleFicha>({
    queryKey: ["general-articles", "ficha", company, articleId],
    queryFn: async () => {
      const { data } = await axiosInstance.get(
        `/${company}/general-articles/${articleId}`,
      );
      return data;
    },
    enabled: Boolean(enabled && company && articleId),
    staleTime: 60_000,
  });
}

export function useAeronauticalPurchaseTrail(
  articleId: number | null,
  company: string | undefined,
  enabled = true,
) {
  return useQuery<AeronauticalPurchaseTrail>({
    queryKey: ["warehouse-articles", "purchase-trail", company, articleId],
    queryFn: async () => {
      const { data } = await axiosInstance.get(
        `/${company}/purchase/articles/${articleId}/trail`,
      );
      return data;
    },
    enabled: Boolean(enabled && company && articleId),
    staleTime: 60_000,
  });
}

export function useGeneralArticlePurchaseTrail(
  articleId: number | null,
  company: string | undefined,
  enabled = true,
) {
  return useQuery<GeneralArticlePurchaseTrail>({
    queryKey: ["general-articles", "purchase-trail", company, articleId],
    queryFn: async () => {
      const { data } = await axiosInstance.get(
        `/${company}/purchase/general-articles/${articleId}/trail`,
      );
      return data;
    },
    enabled: Boolean(enabled && company && articleId),
    staleTime: 60_000,
  });
}
