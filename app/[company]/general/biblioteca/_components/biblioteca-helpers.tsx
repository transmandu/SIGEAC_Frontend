"use client";

import { Skeleton } from "@/components/ui/skeleton";
import type { FolderNode } from "@/lib/libraryService";

export interface FolderActionTarget {
  node: FolderNode;
  departmentId: number;
  departmentName: string;
}

// Aplana la lista de departamentos (incluidos los que vengan dentro de
// `descendants`) y descarta duplicados por id para mostrar cada departamento
// una sola vez como carpeta individual en la biblioteca.
export const flattenUniqueDepartments = (list: any[]): any[] => {
  const seen = new Set<number>();
  const result: any[] = [];

  const visit = (items: any[]) => {
    for (const dept of items) {
      const id = Number(dept?.id);
      if (!Number.isNaN(id) && !seen.has(id)) {
        seen.add(id);
        result.push({ ...dept, descendants: [] });
      }
      if (Array.isArray(dept?.descendants) && dept.descendants.length > 0) {
        visit(dept.descendants);
      }
    }
  };

  visit(list);
  return result;
};

export const expiryOf = (doc: any): string | null =>
  doc.latest_version?.expiration_date ?? doc.expiration_date ?? null;

export function TreeSkeleton() {
  return (
    <div className="space-y-2 p-2">
      {[0, 1, 2, 3, 4].map((i) => (
        <Skeleton key={i} className="h-8" style={{ width: `${95 - i * 9}%` }} />
      ))}
    </div>
  );
}

export function WorkspaceSkeleton() {
  return (
    <div className="space-y-3">
      {[0, 1, 2, 3, 4].map((i) => (
        <Skeleton key={i} className="h-14 w-full rounded-xl" />
      ))}
    </div>
  );
}

// Un solo colador para todas las comparaciones: `localeCompare` con opciones
// crea uno nuevo en cada llamada y ordenar cientos de títulos se notaba.
export const TITLE_COLLATOR = new Intl.Collator("es", {
  numeric: true,
  sensitivity: "base",
});

export const BIBLIOTECA_SECTIONS = [
  "carpetas",
  "favoritos",
  "recientes",
  "papelera",
] as const;

/** Cuántos documentos recientes se listan (el servidor recuerda hasta 50). */
export const RECENTS_SHOWN = 30;
