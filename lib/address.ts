export interface StructuredAddress {
  address?: string | null;
  parish?: string | null;
  municipality?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
}

/**
 * Construye la dirección completa de un empleado o referencia personal a partir
 * de sus componentes (dirección, parroquia, municipio, ciudad, estado y país).
 */
export function fullAddress(record?: StructuredAddress | null): string {
  if (!record) return "";

  return [
    record.address,
    record.parish,
    record.municipality,
    record.city,
    record.state,
    record.country,
  ]
    .map((part) => (typeof part === "string" ? part.trim() : ""))
    .filter(Boolean)
    .join(", ");
}
