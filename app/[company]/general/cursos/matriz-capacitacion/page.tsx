"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { BookOpen, Layers3, Users } from "lucide-react";

import { ContentLayout } from "@/components/layout/ContentLayout";
import { CreateSmsTrainingGroupDialog } from "@/components/dialogs/general/CreateSmsTrainingGroupDialog";
import { CreateSmsTrainingModuleDialog } from "@/components/dialogs/general/CreateSmsTrainingModuleDialog";
import { CreateSmsTrainingModulePatternDialog } from "@/components/dialogs/general/CreateSmsTrainingModulePatternDialog";
import {
  SegmentedTabs,
  SegmentedTabsContent,
  SegmentedTabsList,
  SegmentedTabsTrigger,
} from "@/components/misc/SegmentedTabs";
import { useGetSmsTrainingGroups } from "@/hooks/curso/useGetSmsTrainingGroups";
import { useGetSmsTrainingModules } from "@/hooks/curso/useGetSmsTrainingModules";
import { useGetSmsTrainingModulePatterns } from "@/hooks/curso/useGetSmsTrainingModulePatterns";
import { useTabParam } from "@/hooks/helpers/use-tab-param";
import { useCompanyStore } from "@/stores/CompanyStore";
import { CoursesDataTable } from "@/app/[company]/general/cursos/_components/CoursesDataTable";
import { CoursesPageHeader } from "@/app/[company]/general/cursos/_components/CoursesPageHeader";
import { CoursesToolbar } from "@/app/[company]/general/cursos/_components/CoursesToolbar";
import { SmsTrainingGroupEmployees } from "./_components/SmsTrainingGroupEmployees";
import { columns as groupColumns } from "./columns";
import { moduleColumns } from "./module-columns";
import { patternColumns } from "./pattern-columns";

const MATRIX_TABS = ["groups", "modules", "patterns"] as const;
type TabValue = (typeof MATRIX_TABS)[number];

const SmsTrainingMatrixPage = () => {
  const { selectedCompany } = useCompanyStore();
  const [tab, setTab] = useTabParam(MATRIX_TABS, "groups");
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);

  const groupsQuery = useGetSmsTrainingGroups(selectedCompany?.slug);
  const modulesQuery = useGetSmsTrainingModules(selectedCompany?.slug);
  const patternsQuery = useGetSmsTrainingModulePatterns(selectedCompany?.slug);

  const filteredGroups = useMemo(() => {
    const data = groupsQuery.data ?? [];
    const q = deferredSearch.trim().toLowerCase();
    if (!q) return data;

    return data.filter(
      (group) =>
        group.name?.toLowerCase().includes(q) ||
        group.description?.toLowerCase().includes(q) ||
        group.pattern?.name?.toLowerCase().includes(q) ||
        group.job_titles.some((jobTitle) =>
          jobTitle.name.toLowerCase().includes(q),
        ),
    );
  }, [groupsQuery.data, deferredSearch]);

  const filteredModules = useMemo(() => {
    const data = modulesQuery.data ?? [];
    const q = deferredSearch.trim().toLowerCase();
    if (!q) return data;

    return data.filter(
      (module) =>
        String(module.number).includes(q) ||
        module.name?.toLowerCase().includes(q) ||
        module.description?.toLowerCase().includes(q),
    );
  }, [modulesQuery.data, deferredSearch]);

  const filteredPatterns = useMemo(() => {
    const data = patternsQuery.data ?? [];
    const q = deferredSearch.trim().toLowerCase();
    if (!q) return data;

    return data.filter(
      (pattern) =>
        pattern.name?.toLowerCase().includes(q) ||
        pattern.description?.toLowerCase().includes(q) ||
        pattern.modules.some((module) => module.name.toLowerCase().includes(q)),
    );
  }, [patternsQuery.data, deferredSearch]);

  const activeMeta =
    tab === "groups"
      ? {
          count: groupsQuery.data ? filteredGroups.length : undefined,
          singular: "grupo",
          plural: "grupos",
          placeholder: "Buscar grupos, patrones o cargos…",
        }
      : tab === "modules"
        ? {
            count: modulesQuery.data ? filteredModules.length : undefined,
            singular: "módulo",
            plural: "módulos",
            placeholder: "Buscar módulos por número o nombre…",
          }
        : {
            count: patternsQuery.data ? filteredPatterns.length : undefined,
            singular: "patrón",
            plural: "patrones",
            placeholder: "Buscar patrones o módulos…",
          };

  const initialLoading =
    !selectedCompany?.slug ||
    (groupsQuery.isLoading && !groupsQuery.data && tab === "groups") ||
    (modulesQuery.isLoading && !modulesQuery.data && tab === "modules") ||
    (patternsQuery.isLoading && !patternsQuery.data && tab === "patterns");

  return (
    <ContentLayout
      title="Programación de Personal Aeronáutico"
      loading={initialLoading}
    >
      <div className="flex flex-col gap-6">
        <CoursesPageHeader
          title="Programación de Personal Aeronáutico"
          description="Administre grupos, módulos y patrones de capacitación del personal aeronáutico."
        />

        <SegmentedTabs
          value={tab}
          onValueChange={(value) => {
            setTab(value as TabValue);
            setSearch("");
          }}
        >
          <SegmentedTabsList>
            <SegmentedTabsTrigger value="groups" className="gap-1.5">
              <Users className="h-4 w-4" />
              Grupos
            </SegmentedTabsTrigger>
            <SegmentedTabsTrigger value="modules" className="gap-1.5">
              <BookOpen className="h-4 w-4" />
              Módulos
            </SegmentedTabsTrigger>
            <SegmentedTabsTrigger value="patterns" className="gap-1.5">
              <Layers3 className="h-4 w-4" />
              Patrones
            </SegmentedTabsTrigger>
          </SegmentedTabsList>

          <div className="mt-4">
            <CoursesToolbar
              search={{
                value: search,
                onChange: setSearch,
                placeholder: activeMeta.placeholder,
              }}
              count={{
                value: activeMeta.count,
                singular: activeMeta.singular,
                plural: activeMeta.plural,
              }}
            />
          </div>

          <SegmentedTabsContent value="groups" className="mt-3">
            <CoursesDataTable
              columns={groupColumns}
              data={filteredGroups}
              isError={groupsQuery.isError}
              errorMessage="No se pudieron cargar los grupos de capacitación."
              onRetry={() => void groupsQuery.refetch()}
              filtered={Boolean(deferredSearch.trim())}
              onClearExternalFilters={() => setSearch("")}
              loading={groupsQuery.isPending}
              emptyMessage="No se han encontrado grupos de capacitación."
              getRowId={(row) => String(row.id)}
              actions={<CreateSmsTrainingGroupDialog />}
              renderSubRow={(row) => (
                <SmsTrainingGroupEmployees group={row.original} />
              )}
            />
          </SegmentedTabsContent>

          <SegmentedTabsContent value="modules" className="mt-3">
            <CoursesDataTable
              columns={moduleColumns}
              data={filteredModules}
              isError={modulesQuery.isError}
              errorMessage="No se pudieron cargar los módulos."
              onRetry={() => void modulesQuery.refetch()}
              filtered={Boolean(deferredSearch.trim())}
              onClearExternalFilters={() => setSearch("")}
              loading={modulesQuery.isPending}
              emptyMessage="No se han encontrado módulos."
              getRowId={(row) => String(row.id)}
              actions={<CreateSmsTrainingModuleDialog />}
            />
          </SegmentedTabsContent>

          <SegmentedTabsContent value="patterns" className="mt-3">
            <CoursesDataTable
              columns={patternColumns}
              data={filteredPatterns}
              isError={patternsQuery.isError}
              errorMessage="No se pudieron cargar los patrones."
              onRetry={() => void patternsQuery.refetch()}
              filtered={Boolean(deferredSearch.trim())}
              onClearExternalFilters={() => setSearch("")}
              loading={patternsQuery.isPending}
              emptyMessage="No se han encontrado patrones."
              getRowId={(row) => String(row.id)}
              actions={<CreateSmsTrainingModulePatternDialog />}
            />
          </SegmentedTabsContent>
        </SegmentedTabs>
      </div>
    </ContentLayout>
  );
};

export default SmsTrainingMatrixPage;
