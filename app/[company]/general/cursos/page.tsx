"use client";

import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { AlertTriangle, GraduationCap } from "lucide-react";

import { ContentLayout } from "@/components/layout/ContentLayout";
import CreateCourseDialog from "@/components/dialogs/general/CreateCourseDialog";
import {
  SegmentedTabs,
  SegmentedTabsContent,
  SegmentedTabsList,
  SegmentedTabsTrigger,
} from "@/components/misc/SegmentedTabs";
import { useTourContext } from "@/components/tour/TourProvider";
import { cursosIndexSteps } from "@/components/tour/steps/general/cursos/cursos";
import { useGetCoursesByDeparment } from "@/hooks/curso/useGetCoursesByDeparment";
import { useGetSMSTrainingExpiring } from "@/hooks/sms/useGetSMSTrainingExpiring";
import { useTabParam } from "@/hooks/helpers/use-tab-param";
import { useCompanyStore } from "@/stores/CompanyStore";
import { CoursesDataTable } from "./_components/CoursesDataTable";
import { CoursesPageHeader } from "./_components/CoursesPageHeader";
import { CoursesToolbar } from "./_components/CoursesToolbar";
import { PorExpirarTab } from "./_components/PorExpirarTab";
import { columns } from "./columns";

const COURSE_TABS = ["cursos", "por-expirar"] as const;
type CourseTab = (typeof COURSE_TABS)[number];

const CoursePage = () => {
  const { selectedCompany } = useCompanyStore();
  const [tab, setTab] = useTabParam(COURSE_TABS, "cursos");
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);

  const { registerTour, unregisterTour } = useTourContext();

  const {
    data: courses,
    isLoading,
    isError,
    refetch,
  } = useGetCoursesByDeparment(selectedCompany?.slug);

  const { data: expiring } = useGetSMSTrainingExpiring(selectedCompany?.slug);

  useEffect(() => {
    registerTour("cursos-index", "Cursos", cursosIndexSteps);
    return () => unregisterTour("cursos-index");
  }, [registerTour, unregisterTour]);

  const filteredCourses = useMemo(() => {
    const list = courses ?? [];
    const q = deferredSearch.trim().toLowerCase();
    if (!q) return list;

    return list.filter(
      (course) =>
        course.name?.toLowerCase().includes(q) ||
        course.instructor?.toLowerCase().includes(q) ||
        course.course_type?.toLowerCase().includes(q) ||
        course.description?.toLowerCase().includes(q),
    );
  }, [courses, deferredSearch]);

  const initialLoading = !selectedCompany?.slug || (isLoading && !courses);

  return (
    <ContentLayout title="Cursos" loading={initialLoading}>
      <div className="flex flex-col gap-6">
        <CoursesPageHeader
          title="Cursos"
          description="Gestione los cursos programados y supervise las capacitaciones próximas a vencer."
        />

        <SegmentedTabs
          value={tab}
          onValueChange={(value) => setTab(value as CourseTab)}
        >
          <SegmentedTabsList>
            <SegmentedTabsTrigger value="cursos" className="gap-1.5">
              <GraduationCap className="h-4 w-4" />
              Cursos
            </SegmentedTabsTrigger>
            <SegmentedTabsTrigger value="por-expirar" className="gap-1.5">
              <AlertTriangle className="h-4 w-4" />
              Por expirar
              {expiring && expiring.length > 0 ? (
                <span className="ml-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500/15 px-1 text-[10px] font-semibold tabular-nums text-amber-700 dark:text-amber-300">
                  {expiring.length}
                </span>
              ) : null}
            </SegmentedTabsTrigger>
          </SegmentedTabsList>

          <SegmentedTabsContent value="cursos" className="mt-4 space-y-3">
            <CoursesToolbar
              search={{
                value: search,
                onChange: setSearch,
                placeholder: "Buscar por nombre, tipo o instructor…",
              }}
              count={{
                value: courses ? filteredCourses.length : undefined,
                singular: "curso",
                plural: "cursos",
              }}
            />

            <CoursesDataTable
              columns={columns}
              data={filteredCourses}
              loading={isLoading}
              isError={isError}
              errorMessage="No se pudieron cargar los cursos."
              onRetry={() => void refetch()}
              filtered={Boolean(deferredSearch.trim())}
              onClearExternalFilters={() => setSearch("")}
              emptyMessage="No hay cursos registrados en esta empresa."
              getRowId={(row) => String(row.id)}
              actions={<CreateCourseDialog title="Crear curso" />}
            />
          </SegmentedTabsContent>

          <SegmentedTabsContent value="por-expirar" className="mt-4">
            <PorExpirarTab />
          </SegmentedTabsContent>
        </SegmentedTabs>
      </div>
    </ContentLayout>
  );
};

export default CoursePage;
