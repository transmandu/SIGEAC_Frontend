import { Company } from "@/types";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { resetSidebarState } from "@/lib/sidebar-state";

interface CompanyState {
  selectedCompany: Company | null;
  selectedStation: string;

  setSelectedCompany: (company: Company | null) => void;
  setSelectedStation: (station: string) => void;
  reset: () => void;
}

const initialState = {
  selectedCompany: null,
  selectedStation: "",
};

export const useCompanyStore = create<CompanyState>()(
  persist(
    (set, get) => ({
      ...initialState,

      /**
       * IMPORTANTE:
       * cambiar empresa invalida cualquier estación previa
       */
      setSelectedCompany: (company) => {
        // El menú recuerda cómo lo dejó el usuario en una empresa; en otra
        // empieza de cero. Elegir la misma empresa no lo toca.
        if (company?.slug !== get().selectedCompany?.slug) {
          resetSidebarState();
        }

        set({
          selectedCompany: company,
          selectedStation: "",
        });
      },

      /**
       * estación independiente, pero normalmente viene del bootstrap
       */
      setSelectedStation: (station) =>
        set({
          selectedStation: station,
        }),

      /**
       * reset total consistente
       */
      reset: () => {
        resetSidebarState();

        set({
          selectedCompany: null,
          selectedStation: "",
        });
      },
    }),
    {
      name: "company-storage",

      /**
       * Persistimos solo lo necesario
       */
      partialize: (state) => ({
        selectedCompany: state.selectedCompany,
        selectedStation: state.selectedStation,
      }),
    },
  ),
);
