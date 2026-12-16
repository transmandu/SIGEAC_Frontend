"use client";

import { useQuery } from "@tanstack/react-query";

export interface GeoOption {
  value: string;
  label: string;
  code?: string;
}

const fetchGeo = async (
  params: Record<string, string>,
): Promise<GeoOption[]> => {
  const qs = new URLSearchParams(params);
  const res = await fetch(`/api/geo?${qs.toString()}`);
  if (!res.ok) return [];
  const data = (await res.json()) as { options?: GeoOption[] };
  return data.options ?? [];
};

const GEO_STALE_TIME = Infinity;
const GEO_GC_TIME = 1000 * 60 * 60;

export function useGeoCountries() {
  return useQuery({
    queryKey: ["geo", "countries"],
    queryFn: () => fetchGeo({ type: "countries" }),
    staleTime: GEO_STALE_TIME,
    gcTime: GEO_GC_TIME,
  });
}

export function useGeoStates(country: string) {
  const trimmed = country.trim();
  return useQuery({
    queryKey: ["geo", "states", trimmed],
    queryFn: () => fetchGeo({ type: "states", country: trimmed }),
    enabled: trimmed.length > 0,
    staleTime: GEO_STALE_TIME,
    gcTime: GEO_GC_TIME,
  });
}

export function useGeoCities(country: string, state: string) {
  const c = country.trim();
  const s = state.trim();
  return useQuery({
    queryKey: ["geo", "cities", c, s],
    queryFn: () => fetchGeo({ type: "cities", country: c, state: s }),
    enabled: c.length > 0 && s.length > 0,
    staleTime: GEO_STALE_TIME,
    gcTime: GEO_GC_TIME,
  });
}

export function useGeoMunicipalities(country: string, state: string) {
  const c = country.trim();
  const s = state.trim();
  return useQuery({
    queryKey: ["geo", "municipalities", c, s],
    queryFn: () => fetchGeo({ type: "municipalities", country: c, state: s }),
    enabled: c.length > 0 && s.length > 0,
    staleTime: GEO_STALE_TIME,
    gcTime: GEO_GC_TIME,
  });
}

export function useGeoParishes(
  country: string,
  state: string,
  municipality: string,
) {
  const c = country.trim();
  const s = state.trim();
  const m = municipality.trim();
  return useQuery({
    queryKey: ["geo", "parishes", c, s, m],
    queryFn: () =>
      fetchGeo({
        type: "parishes",
        country: c,
        state: s,
        municipality: m,
      }),
    enabled: c.length > 0 && s.length > 0 && m.length > 0,
    staleTime: GEO_STALE_TIME,
    gcTime: GEO_GC_TIME,
  });
}
