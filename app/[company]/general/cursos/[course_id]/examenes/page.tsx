"use client";

import { useCallback, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  CalendarDays,
  FilePlus2,
  FileText,
  Lock,
  Trash2,
  UploadCloud,
} from "lucide-react";

import { useDeleteCourseExam } from "@/actions/general/cursos/actions";
import { ConfirmDeleteDialog } from "@/components/dialogs/shared/ConfirmDeleteDialog";
import { FormDialogContent } from "@/components/dialogs/shared/FormDialogContent";
import { CreateExamForm } from "@/components/forms/aerolinea/sms/CreateExamForm";
import { CourseExamCombobox } from "@/components/forms/general/cursos/_components/CourseExamCombobox";
import { BulkCreateCourseExamForm } from "@/components/forms/general/examenes/BulkCreateCourseExamForm";
import { ContentLayout } from "@/components/layout/ContentLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { ActionTriggerButton } from "@/components/misc/ActionTriggerButton";
import { EmptyState } from "@/components/misc/EmptyState";
import { TagBadge } from "@/components/misc/TagBadge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetCourseById } from "@/hooks/curso/useGetCourseById";
import { useGetCourseExamAttendance } from "@/hooks/curso/useGetCourseExamAttendance";
import { useGetCourseExams } from "@/hooks/curso/useGetCourseExams";
import {
  courseStatusLabelEs,
  courseStatusTone,
  isCourseClosedStatus,
} from "@/lib/cursos/statuses";
import { formatCalendarDate } from "@/lib/date";
import { cn } from "@/lib/utils";
import { useCompanyStore } from "@/stores/CompanyStore";
import { ExamResultsSection } from "./_components/ExamResultsSection";

const COURSE_TYPE_LABELS: Record<string, string> = {
  INICIAL: "Inicial",
  RECURRENTE: "Recurrente",
};

const courseTypeLabel = (value?: string | null) => {
  if (!value) return "N/A";
  const key = value.trim().toUpperCase();
  return COURSE_TYPE_LABELS[key] ?? key;
};

const surfaceCardClass =
  "rounded-xl border border-slate-200 bg-white dark:border-slate-700/60 dark:bg-slate-900/60";

const ExamHeaderSkeleton = () => (
  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
    <div className="space-y-2">
      <Skeleton className="h-7 w-64 max-w-full" />
      <Skeleton className="h-4 w-72 max-w-full" />
    </div>
    <Skeleton className="h-9 w-36 rounded-lg" />
  </div>
);

const ExamsSkeleton = () => (
  <div className={cn(surfaceCardClass, "space-y-4 p-5")}>
    <div className="flex items-center gap-2.5">
      <Skeleton className="size-8 rounded-lg" />
      <div className="space-y-1.5">
        <Skeleton className="h-4 w-36" />
        <Skeleton className="h-3 w-56 max-w-full" />
      </div>
    </div>
    <div className="flex flex-col gap-2 sm:flex-row">
      <Skeleton className="h-10 flex-1 rounded-lg" />
      <Skeleton className="h-10 w-28 rounded-lg" />
    </div>
    <Skeleton className="h-20 w-full rounded-lg" />
  </div>
);

const ManageExamsPage = () => {
  const { course_id } = useParams<{ course_id: string }>();
  const { selectedCompany } = useCompanyStore();
  const [selectedExamId, setSelectedExamId] = useState<string>("");
  const [openCreateExam, setOpenCreateExam] = useState(false);
  const [openDeleteExam, setOpenDeleteExam] = useState(false);
  const [openBulkExam, setOpenBulkExam] = useState(false);
  const [bulkRunning, setBulkRunning] = useState(false);

  const { deleteCourseExam } = useDeleteCourseExam();

  const {
    data: course,
    isLoading: isCourseLoading,
    isError: isCourseError,
  } = useGetCourseById({
    id: course_id,
    company: selectedCompany?.slug,
  });

  const {
    data: exams,
    isLoading: isExamsLoading,
    isError: isExamsError,
  } = useGetCourseExams({ course_id, company: selectedCompany?.slug });

  /**
   * El examen activo sale de la lista, no de un estado que pueda quedar
   * apuntando a un examen eliminado. Si el usuario aún no ha elegido uno, se
   * usa el primero: así la página abre con resultados en vez de un panel vacío.
   */
  const activeExamId = useMemo(() => {
    const ids = exams?.map((exam) => exam.id.toString()) ?? [];
    if (selectedExamId && ids.includes(selectedExamId)) return selectedExamId;
    return ids[0] ?? "";
  }, [exams, selectedExamId]);

  const selectedExam = useMemo(
    () => exams?.find((exam) => exam.id.toString() === activeExamId),
    [exams, activeExamId],
  );

  const {
    data: attendanceList,
    isLoading: isAttendanceListLoading,
    isError: isAttendanceListError,
  } = useGetCourseExamAttendance({
    company: selectedCompany?.slug,
    course_id,
    exam_id: activeExamId || undefined,
  });

  const isCourseClosed = isCourseClosedStatus(course?.status);
  const attendanceRows = useMemo(() => attendanceList ?? [], [attendanceList]);

  const handleDeleteExam = async () => {
    if (!selectedExam) return;

    try {
      await deleteCourseExam.mutateAsync({
        company: selectedCompany!.slug,
        id: selectedExam.id.toString(),
      });

      setSelectedExamId("");
      setOpenDeleteExam(false);
    } catch {
      // La mutación ya muestra el error; el diálogo queda abierto.
    }
  };

  const handleBulkOpenChange = useCallback(
    (next: boolean) => {
      if (!next && bulkRunning) return;
      setOpenBulkExam(next);
    },
    [bulkRunning],
  );

  const initialLoading =
    !selectedCompany?.slug || (isCourseLoading && !course && isExamsLoading);

  return (
    <ContentLayout title="Gestionar Exámenes" loading={initialLoading}>
      <div className="flex flex-col gap-6">
        <PageHeader currentLabel="Exámenes" />

        {/* Cabecera limpia alineada a la Guía Maestra */}
        {isCourseLoading ? (
          <ExamHeaderSkeleton />
        ) : (
          <header className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-foreground">
                  Gestión de exámenes
                </h1>
                {course && (
                  <TagBadge tone={courseStatusTone(course.status)}>
                    {courseStatusLabelEs(course.status)}
                  </TagBadge>
                )}
                {course?.course_type && (
                  <TagBadge tone="slate">
                    {courseTypeLabel(course.course_type)}
                  </TagBadge>
                )}
              </div>
              <p className="text-sm text-muted-foreground">
                <span className="font-medium text-foreground">
                  {course?.name ?? "Curso"}
                </span>
                {course?.department?.name ? ` · ${course.department.name}` : ""}
                {course?.instructor
                  ? ` · Instructor: ${course.instructor}`
                  : ""}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 max-sm:w-full max-sm:*:flex-1 lg:shrink-0">
              {isCourseClosed ? (
                <TagBadge tone="amber" icon={Lock}>
                  Curso cerrado · solo lectura
                </TagBadge>
              ) : (
                <>
                  {selectedExam && (
                    <ActionTriggerButton
                      type="button"
                      size="sm"
                      onClick={() => setOpenBulkExam(true)}
                    >
                      <UploadCloud className="size-4" />
                      Carga masiva
                    </ActionTriggerButton>
                  )}
                  <ActionTriggerButton
                    type="button"
                    size="sm"
                    onClick={() => setOpenCreateExam(true)}
                  >
                    <FilePlus2 className="size-4" />
                    Agregar examen
                  </ActionTriggerButton>
                </>
              )}
            </div>
          </header>
        )}

        {isCourseError && (
          <Alert variant="destructive">
            <AlertCircle className="size-4" />
            <AlertTitle>No se pudo cargar la información del curso</AlertTitle>
            <AlertDescription>
              Revise su conexión y vuelva a intentarlo. Los exámenes se pueden
              gestionar igualmente, pero faltan los datos del curso.
            </AlertDescription>
          </Alert>
        )}

        {/* Selector de examen */}
        {isExamsLoading ? (
          <ExamsSkeleton />
        ) : isExamsError ? (
          <Alert variant="destructive">
            <AlertCircle className="size-4" />
            <AlertTitle>No se pudieron cargar los exámenes</AlertTitle>
            <AlertDescription>
              Revise su conexión y vuelva a intentarlo. Si el problema persiste,
              contacte al administrador del sistema.
            </AlertDescription>
          </Alert>
        ) : !exams || exams.length === 0 ? (
          <div className={surfaceCardClass}>
            <EmptyState
              icon={FileText}
              title="Aún no hay exámenes registrados"
              description="Registre el primer examen del curso para empezar a gestionar notas y documentos."
              className="px-6 py-12"
              action={
                isCourseClosed ? undefined : (
                  <ActionTriggerButton
                    type="button"
                    size="sm"
                    onClick={() => setOpenCreateExam(true)}
                  >
                    <FilePlus2 className="size-4" />
                    Agregar primer examen
                  </ActionTriggerButton>
                )
              }
            />
          </div>
        ) : (
          <div className="space-y-6">
            {/* Tarjeta de examen activo */}
            <section className={cn(surfaceCardClass, "space-y-4 p-5")}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <FileText className="size-4" />
                  </span>
                  <div>
                    <h2 className="text-base font-semibold leading-tight text-foreground">
                      Exámenes del curso
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Seleccione un examen para gestionar sus resultados
                    </p>
                  </div>
                </div>
                <TagBadge tone="slate" className="shrink-0 tabular-nums">
                  {exams.length} {exams.length === 1 ? "examen" : "exámenes"}
                </TagBadge>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <CourseExamCombobox
                  value={activeExamId}
                  onChange={setSelectedExamId}
                  exams={exams}
                  className="sm:flex-1"
                />

                {!isCourseClosed && (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!selectedExam || deleteCourseExam.isPending}
                    onClick={() => setOpenDeleteExam(true)}
                    className="h-10 shrink-0 gap-2 border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="size-4" />
                    Eliminar
                  </Button>
                )}
              </div>

              {selectedExam && (
                <div className="rounded-lg border border-border/60 bg-muted/20 px-4 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-foreground">
                      {selectedExam.name}
                    </p>
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground tabular-nums">
                      <CalendarDays className="size-3.5 shrink-0" />
                      {formatCalendarDate(selectedExam.exam_date, "long")}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                    {selectedExam.description?.trim() ||
                      "Sin descripción registrada."}
                  </p>
                </div>
              )}
            </section>

            <ExamResultsSection
              key={activeExamId}
              company={selectedCompany?.slug || ""}
              examId={activeExamId}
              attendanceRows={attendanceRows}
              isLoading={isAttendanceListLoading}
              isError={isAttendanceListError}
              readOnly={isCourseClosed}
            />
          </div>
        )}
      </div>

      <Dialog open={openCreateExam} onOpenChange={setOpenCreateExam}>
        <FormDialogContent
          icon={FilePlus2}
          title="Agregar examen al curso"
          description="Registre el nombre, la fecha y una descripción breve del examen."
          className="sm:max-w-lg"
        >
          <CreateExamForm
            courseId={course_id}
            onClose={() => setOpenCreateExam(false)}
          />
        </FormDialogContent>
      </Dialog>

      <Dialog open={openBulkExam} onOpenChange={handleBulkOpenChange}>
        <FormDialogContent
          icon={UploadCloud}
          title="Cargar exámenes en lote"
          description="Asigne cada archivo a un empleado inscrito usando la cédula en el nombre."
          className="sm:max-w-2xl"
        >
          {selectedExam && (
            <BulkCreateCourseExamForm
              examId={selectedExam.id.toString()}
              examName={selectedExam.name}
              courseId={course_id}
              onClose={() => setOpenBulkExam(false)}
              onRunningChange={setBulkRunning}
            />
          )}
        </FormDialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={openDeleteExam}
        onOpenChange={(next: boolean) => {
          if (!deleteCourseExam.isPending) setOpenDeleteExam(next);
        }}
        title="Eliminar examen"
        entityName={selectedExam?.name}
        warning="Se eliminarán también los resultados y documentos de los participantes."
        confirmLabel="Eliminar examen"
        isPending={deleteCourseExam.isPending}
        onConfirm={handleDeleteExam}
      />
    </ContentLayout>
  );
};

export default ManageExamsPage;
