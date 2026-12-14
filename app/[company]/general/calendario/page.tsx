"use client";

import Link from "next/link";
import { Settings } from "lucide-react";

import { ContentLayout } from "@/components/layout/ContentLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { ActionTriggerButton } from "@/components/misc/ActionTriggerButton";
import { useIsSuperuser } from "@/hooks/helpers/useIsSuperuser";
import { useCompanyStore } from "@/stores/CompanyStore";
import { EventCalendar } from "./_components/EventCalendar";

const EventCalendarPage = () => {
  const { selectedCompany } = useCompanyStore();
  const isSuperuser = useIsSuperuser();

  return (
    <ContentLayout
      title="Calendario de Eventos"
      loading={!selectedCompany?.slug}
    >
      <div className="flex flex-col gap-6 pb-8">
        <PageHeader />

        <div className="flex flex-col gap-3 border-b pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Calendario de Eventos
            </h1>
            <p className="text-sm text-muted-foreground">
              Vista compartida de eventos del sistema, según lo que corresponde
              ver a su usuario.
            </p>
          </div>

          {isSuperuser && selectedCompany?.slug && (
            <ActionTriggerButton asChild className="max-sm:w-full">
              <Link
                href={`/${selectedCompany.slug}/general/calendario/administrar`}
              >
                <Settings className="mr-2 size-4" />
                Administrar
              </Link>
            </ActionTriggerButton>
          )}
        </div>

        <EventCalendar />
      </div>
    </ContentLayout>
  );
};

export default EventCalendarPage;
