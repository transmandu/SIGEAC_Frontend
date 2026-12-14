"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

import {
  ContentLoader,
  type ContentLoaderProps,
} from "@/components/misc/ContentLoader";
import { usePageTitle } from "@/contexts/PageTitleContext";
import { setPageTitle } from "@/lib/document-title";
import { useCompanyStore } from "@/stores/CompanyStore";

interface ContentLayoutProps {
  title: string;
  /**
   * Activa el cargador interno del área de contenido en carga inicial / F5.
   * Un latch interno por compañía garantiza que, una vez montada la pantalla,
   * búsquedas, filtros, pestañas o paginación nunca vuelvan a desmontar `children`.
   */
  loading?: boolean;
  /** Progreso real de consultas iniciales (p. ej. `{ completed: 2, total: 3 }`). */
  loadingProgress?: ContentLoaderProps["progress"];
  /** Texto opcional mientras carga (por defecto "Cargando {title}..."). */
  loadingLabel?: string;
  children: React.ReactNode;
}

/**
 * El Navbar ya NO se renderiza aquí: vive en DashboardLayout para que
 * persista entre navegaciones. Este componente publica el título de la página
 * al Navbar, mantiene el contenedor de contenido y, cuando `loading` está
 * activo en la carga inicial de la compañía, muestra el cargador interno hasta
 * que la vista esté lista de una vez.
 */
export function ContentLayout({
  title,
  loading = false,
  loadingProgress,
  loadingLabel,
  children,
}: ContentLayoutProps) {
  const { registerTitle } = usePageTitle();
  const prefersReducedMotion = useReducedMotion();
  const companySlug = useCompanyStore((s) => s.selectedCompany?.slug ?? null);
  const scopeKey = companySlug ?? "__global__";

  // Latch por compañía: una vez cargada la pantalla, ningún filtro/tab/búsqueda
  // vuelve a desmontar el árbol de `children`. Al cambiar de compañía se reinicia.
  const [loadedScope, setLoadedScope] = useState<string | null>(() =>
    !loading ? scopeKey : null,
  );

  if (loadedScope !== null && loadedScope !== scopeKey) {
    setLoadedScope(null);
  } else if (!loading && loadedScope !== scopeKey) {
    setLoadedScope(scopeKey);
  }

  const effectiveLoading = loading && loadedScope !== scopeKey;

  useLayoutEffect(() => registerTitle(title), [registerTitle, title]);

  // Sin cleanup a propósito: el layout saliente desmonta antes de que monte el
  // entrante, y limpiar aquí dejaría la pestaña en "SIGEAC" pelado un instante.
  useEffect(() => setPageTitle(title), [title]);

  return (
    // Ancho completo con un margen propio: `container` imponía un ancho máximo
    // y encima sumaba su padding, dejando la página flotando en pantallas
    // anchas. El tope alto evita la línea de texto interminable.
    <div className="relative z-0 mx-auto w-full max-w-[1600px] px-3 py-6 min-[22rem]:px-5 sm:px-8 lg:px-12">
      <AnimatePresence mode="wait" initial={false}>
        {effectiveLoading ? (
          <motion.div
            key="content-loader"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{
              opacity: 0,
              scale: prefersReducedMotion ? 1 : 0.98,
              transition: {
                duration: prefersReducedMotion ? 0.12 : 0.28,
                delay: prefersReducedMotion ? 0 : 0.1,
                ease: [0.22, 1, 0.36, 1],
              },
            }}
            transition={{ duration: prefersReducedMotion ? 0.1 : 0.16 }}
          >
            <ContentLoader
              title={title}
              label={loadingLabel}
              progress={loadingProgress}
            />
          </motion.div>
        ) : (
          // Solo opacidad (sin `transform`): un `translateY` crearía un
          // containing block que desplazaría hijos `position: fixed`.
          <motion.div
            key="content-ready"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{
              duration: prefersReducedMotion ? 0.1 : 0.2,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
