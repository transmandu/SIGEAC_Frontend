"use client";

import { Bell, CalendarPlus, Palette, ShieldCheck } from "lucide-react";

import { ContentLayout } from "@/components/layout/ContentLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import ProtectedLayout from "@/components/layout/ProtectedLayout";
import LoadingPage from "@/components/misc/LoadingPage";
import {
  SegmentedTabs,
  SegmentedTabsList,
  SegmentedTabsTrigger,
} from "@/components/misc/SegmentedTabs";
import { useTabParam } from "@/hooks/helpers/use-tab-param";
import { useCompanyStore } from "@/stores/CompanyStore";
import { EventTypesPanel } from "./_components/EventTypesPanel";
import { ManualEventsPanel } from "./_components/ManualEventsPanel";
import { NotificationSettingsPanel } from "./_components/NotificationSettingsPanel";
import { SourceAccessPanel } from "./_components/SourceAccessPanel";

const SECTIONS = [
  {
    id: "accesos",
    label: "Permisos de visibilidad",
    description:
      "Defina qué departamentos o usuarios pueden ver los eventos automáticos de cada módulo.",
    icon: ShieldCheck,
  },
  {
    id: "notificaciones",
    label: "Notificaciones in-app",
    description:
      "Active avisos el mismo día o recordatorios previos para los eventos de cada módulo.",
    icon: Bell,
  },
  {
    id: "tipos",
    label: "Tipos de evento",
    description: "Administre el nombre y color de cada categoría.",
    icon: Palette,
  },
  {
    id: "manuales",
    label: "Eventos manuales",
    description:
      "Eventos puntuales creados manualmente, con sus propias reglas de visibilidad.",
    icon: CalendarPlus,
  },
] as const;

type SectionId = (typeof SECTIONS)[number]["id"];
const SECTION_IDS = SECTIONS.map((section) => section.id);

const CalendarAdminPage = () => {
  const { selectedCompany } = useCompanyStore();
  const company = selectedCompany?.slug;
  const [activeSection, setActiveSection] = useTabParam<SectionId>(
    SECTION_IDS,
    "accesos",
  );

  if (!company) return <LoadingPage />;

  const active =
    SECTIONS.find((section) => section.id === activeSection) ?? SECTIONS[0];
  const ActiveIcon = active.icon;

  return (
    <ProtectedLayout roles={["SUPERUSER"]}>
      <ContentLayout title="Administrar Calendario de Eventos">
        <div className="flex flex-col gap-6 pb-8">
          <PageHeader />

          <div className="flex flex-col gap-1 border-b pb-4">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Administrar Calendario de Eventos
            </h1>
            <p className="text-sm text-muted-foreground">
              Configure permisos de visibilidad por módulo, tipos de evento y
              eventos manuales de la empresa.
            </p>
          </div>

          <SegmentedTabs
            value={activeSection}
            onValueChange={(value) => setActiveSection(value as SectionId)}
          >
            <SegmentedTabsList aria-label="Secciones de administración del calendario">
              {SECTIONS.map(({ id, label, icon: Icon }) => (
                <SegmentedTabsTrigger key={id} value={id}>
                  <Icon className="size-3.5 shrink-0" />
                  <span>{label}</span>
                </SegmentedTabsTrigger>
              ))}
            </SegmentedTabsList>
          </SegmentedTabs>

          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700/60 dark:bg-slate-900/60">
            <div className="flex items-center gap-3 border-b border-border/60 bg-muted/30 px-4 py-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                <ActiveIcon className="size-4" />
              </span>
              <div className="min-w-0">
                <h2 className="text-sm font-semibold leading-tight">
                  {active.label}
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {active.description}
                </p>
              </div>
            </div>

            <div className="p-4 sm:p-5">
              {activeSection === "accesos" && (
                <SourceAccessPanel company={company} />
              )}
              {activeSection === "notificaciones" && (
                <NotificationSettingsPanel company={company} />
              )}
              {activeSection === "tipos" && (
                <EventTypesPanel company={company} />
              )}
              {activeSection === "manuales" && (
                <ManualEventsPanel company={company} />
              )}
            </div>
          </section>
        </div>
      </ContentLayout>
    </ProtectedLayout>
  );
};

export default CalendarAdminPage;
