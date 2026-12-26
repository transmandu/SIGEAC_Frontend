"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  Building2,
  CalendarDays,
  Download,
  FileText,
  GraduationCap,
  UserCheck,
  UserRound,
  Users,
} from "lucide-react";

import { DownloadCourseCertificatesDialog } from "@/components/dialogs/general/DownloadCourseCertificatesDialog";
import { FormDialogContent } from "@/components/dialogs/shared/FormDialogContent";
import { AddCourseAttendanceForm } from "@/components/forms/aerolinea/sms/AddCourseAtendanceForm";
import { AddToCourseForm } from "@/components/forms/aerolinea/sms/AddToCourseForm";
import { ContentLayout } from "@/components/layout/ContentLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { ActionTriggerButton } from "@/components/misc/ActionTriggerButton";
import { TagBadge } from "@/components/misc/TagBadge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Dialog } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useCanManageCourses } from "@/hooks/helpers/useCanManageCourses";
import { useGetCourseAttendanceList } from "@/hooks/curso/useGetCourseAttendanceList";
import { useGetCourseAttendanceStats } from "@/hooks/curso/useGetCourseAttendanceStats";
import { useGetCourseById } from "@/hooks/curso/useGetCourseById";
import { useGetCourseExamDocuments } from "@/hooks/curso/useGetCourseExamDocuments";
import {
  courseStatusLabelEs,
  courseStatusTone,
  isCourseClosedStatus,
} from "@/lib/cursos/statuses";
import { formatCalendarDate } from "@/lib/date";
import { cn } from "@/lib/utils";
import { useCompanyStore } from "@/stores/CompanyStore";
import { CourseAttendanceSummaryCard } from "./_components/CourseAttendanceSummaryCard";
import { CourseParticipantsSection } from "./_components/CourseParticipantsSection";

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

const DetailCell = ({
  icon,
  label,
  value,
  subvalue,
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  subvalue?: ReactNode;
}) => (
  <div className="rounded-lg border border-border/60 bg-muted/20 px-3.5 py-3">
    <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
      {icon}
      <span>{label}</span>
    </div>
    <p className="mt-1.5 text-sm font-semibold text-foreground">{value}</p>
    {subvalue ? (
      <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
        {subvalue}
      </p>
    ) : null}
  </div>
);

const CourseDetailSkeleton = () => (
  <div className="space-y-6">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="space-y-2">
        <Skeleton className="h-7 w-72 max-w-full" />
        <Skeleton className="h-4 w-56 max-w-full" />
      </div>
      <div className="flex gap-2">
        <Skeleton className="h-9 w-28 rounded-lg" />
        <Skeleton className="h-9 w-32 rounded-lg" />
        <Skeleton className="h-9 w-28 rounded-lg" />
      </div>
    </div>

    <div className="grid gap-4 lg:grid-cols-3">
      <Skeleton className="h-72 rounded-xl lg:col-span-2" />
      <Skeleton className="h-72 rounded-xl" />
    </div>

    <Skeleton className="h-80 rounded-xl" />
  </div>
);

const ShowCourse = () => {
  const { course_id } = useParams<{ course_id: string }>();
  const { selectedCompany } = useCompanyStore();
  const canDownloadCertificates = useCanManageCourses();

  const [openCertificates, setOpenCertificates] = useState(false);
  const [openParticipants, setOpenParticipants] = useState(false);
  const [openAttendance, setOpenAttendance] = useState(false);
  const [certificateFocusDni, setCertificateFocusDni] = useState<string | null>(
    null,
  );

  const {
    data: course,
    isLoading: isCourseLoading,
    isError: courseError,
  } = useGetCourseById({ id: course_id, company: selectedCompany?.slug });

  const {
    data: attendanceList,
    isLoading: isAttendanceListLoading,
    isError: isAttendanceListError,
  } = useGetCourseAttendanceList({ course_id, company: selectedCompany?.slug });

  const {
    data: attendanceStats,
    isLoading: isAttendanceStatsLoading,
    isError: isAttendanceStatsError,
  } = useGetCourseAttendanceStats(course_id);

  const {
    data: examDocuments,
    isLoading: isExamDocumentsLoading,
    isError: isExamDocumentsError,
  } = useGetCourseExamDocuments({
    company: selectedCompany?.slug,
    course_id,
  });

  const attendance = useMemo(() => attendanceList ?? [], [attendanceList]);

  const totalParticipants = attendanceStats?.total ?? attendance.length;
  const attendedCount =
    attendanceStats?.attended ??
    attendance.filter((item) => Boolean(item.attended)).length;
  const notAttendedCount =
    attendanceStats?.not_attended ??
    Math.max(totalParticipants - attendedCount, 0);

  const rawAttendanceRate =
    attendanceStats?.attended_percentage ??
    (totalParticipants > 0 ? (attendedCount / totalParticipants) * 100 : 0);
  const rawNotAttendedRate =
    attendanceStats?.not_attended_percentage ??
    (totalParticipants > 0 ? (notAttendedCount / totalParticipants) * 100 : 0);
  const attendanceRate = Math.min(
    100,
    Math.max(0, Number(rawAttendanceRate) || 0),
  );
  const notAttendedRate = Math.min(
    100,
    Math.max(0, Number(rawNotAttendedRate) || 0),
  );

  const typeLabel = courseTypeLabel(course?.course_type);
  const durationLabel = course
    ? course.hours != null
      ? `${course.hours} ${course.hours === 1 ? "hora" : "horas"}`
      : course.duration || "N/A"
    : "N/A";

  const isClosed = isCourseClosedStatus(course?.status);
  const initialLoading = !selectedCompany?.slug || (isCourseLoading && !course);

  return (
    <ContentLayout title="Detalles del Curso" loading={initialLoading}>
      <div className="flex flex-col gap-6">
        <PageHeader currentLabel={course?.name} />

        {isCourseLoading && <CourseDetailSkeleton />}

        {courseError && (
          <Alert variant="destructive">
            <AlertCircle className="size-4" />
            <AlertTitle>No se pudo cargar el curso</AlertTitle>
            <AlertDescription>
              Revise su conexión y vuelva a intentarlo. Si el problema persiste,
              contacte al administrador del sistema.
            </AlertDescription>
          </Alert>
        )}

        {course && (
          <>
            {/* Cabecera limpia alineada a la Guía Maestra */}
            <header className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-bold tracking-tight text-foreground">
                    {course.name || "Curso sin nombre"}
                  </h1>
                  <TagBadge tone={courseStatusTone(course.status)}>
                    {courseStatusLabelEs(course.status)}
                  </TagBadge>
                  <TagBadge tone="slate">{typeLabel}</TagBadge>
                </div>
                <p className="text-sm text-muted-foreground">
                  {course.department?.name || "Sin departamento"} ·{" "}
                  {course.instructor
                    ? `Instructor: ${course.instructor}`
                    : "Instructor no asignado"}{" "}
                  · {durationLabel}
                </p>
              </div>

              {/* Acciones rediseñadas con ActionTriggerButton (sin duplicados) */}
              <div className="flex flex-wrap items-center gap-2 lg:shrink-0 max-sm:grid max-sm:grid-cols-2">
                {selectedCompany?.slug && (
                  <ActionTriggerButton asChild size="sm">
                    <Link
                      href={`/${selectedCompany.slug}/general/cursos/${course.id}/examenes`}
                    >
                      <FileText className="size-4" />
                      {isClosed ? "Ver exámenes" : "Exámenes"}
                    </Link>
                  </ActionTriggerButton>
                )}

                {!isClosed && (
                  <>
                    <ActionTriggerButton
                      type="button"
                      size="sm"
                      onClick={() => setOpenParticipants(true)}
                    >
                      <Users className="size-4" />
                      Participantes
                    </ActionTriggerButton>

                    <ActionTriggerButton
                      type="button"
                      size="sm"
                      onClick={() => setOpenAttendance(true)}
                    >
                      <UserCheck className="size-4" />
                      Asistencia
                    </ActionTriggerButton>
                  </>
                )}

                {canDownloadCertificates && (
                  <ActionTriggerButton
                    type="button"
                    size="sm"
                    disabled={!attendance.length}
                    onClick={() => {
                      setCertificateFocusDni(null);
                      setOpenCertificates(true);
                    }}
                  >
                    <Download className="size-4" />
                    Certificados
                  </ActionTriggerButton>
                )}
              </div>
            </header>

            {/* Fila principal: Ficha del curso + Resumen de asistencia */}
            <div className="grid gap-4 lg:grid-cols-3">
              {/* Información y programación (sin datos duplicados) */}
              <section
                className={cn(
                  surfaceCardClass,
                  "flex flex-col p-5 lg:col-span-2",
                )}
              >
                <div className="mb-4 flex items-center gap-2.5">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <GraduationCap className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-base font-semibold leading-tight text-foreground">
                      Información y programación
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Fechas, horario, responsable y objetivo del curso
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <DetailCell
                    icon={
                      <span className="size-2 shrink-0 rounded-full bg-emerald-500" />
                    }
                    label="Inicio"
                    value={formatCalendarDate(course.start_date, "long")}
                    subvalue={
                      course.start_time
                        ? `Hora de inicio: ${course.start_time}`
                        : "Hora no definida"
                    }
                  />

                  <DetailCell
                    icon={
                      <span className="size-2 shrink-0 rounded-full bg-slate-400 dark:bg-slate-500" />
                    }
                    label="Finalización"
                    value={formatCalendarDate(course.end_date, "long")}
                    subvalue={
                      course.end_time
                        ? `Hora de finalización: ${course.end_time}`
                        : "Hora no definida"
                    }
                  />

                  <DetailCell
                    icon={<Building2 className="size-3.5 shrink-0" />}
                    label="Departamento"
                    value={course.department?.name || "N/A"}
                    subvalue={`Tipo: ${typeLabel}`}
                  />

                  <DetailCell
                    icon={<UserRound className="size-3.5 shrink-0" />}
                    label="Instructor"
                    value={course.instructor || "No asignado"}
                    subvalue={`Duración: ${durationLabel}`}
                  />
                </div>

                <div className="mt-4 flex-1 rounded-lg border border-border/60 bg-muted/15 px-3.5 py-3">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <CalendarDays className="size-3.5 shrink-0" />
                    <span>Descripción</span>
                  </div>
                  <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {course.description?.trim() ||
                      "Sin descripción registrada."}
                  </p>
                </div>
              </section>

              <CourseAttendanceSummaryCard
                totalParticipants={totalParticipants}
                attendedCount={attendedCount}
                notAttendedCount={notAttendedCount}
                attendanceRate={attendanceRate}
                notAttendedRate={notAttendedRate}
                isLoading={isAttendanceStatsLoading}
                isError={isAttendanceStatsError}
                hasFallbackAttendance={attendance.length > 0}
              />
            </div>

            <CourseParticipantsSection
              company={selectedCompany?.slug}
              attendance={attendance}
              isLoading={isAttendanceListLoading}
              isError={isAttendanceListError}
              examDocuments={examDocuments}
              isExamDocumentsLoading={isExamDocumentsLoading}
              isExamDocumentsError={isExamDocumentsError}
              canDownloadCertificates={canDownloadCertificates}
              isClosed={isClosed}
              onOpenParticipants={() => setOpenParticipants(true)}
              onDownloadCertificate={(dni) => {
                setCertificateFocusDni(dni);
                setOpenCertificates(true);
              }}
            />
          </>
        )}
      </div>

      {course && !isClosed && (
        <>
          <Dialog open={openParticipants} onOpenChange={setOpenParticipants}>
            <FormDialogContent
              icon={Users}
              title="Participantes del curso"
              description="Agregue o retire personas inscritas en este curso."
              className="sm:max-w-2xl"
            >
              <AddToCourseForm
                initialData={course}
                onClose={() => setOpenParticipants(false)}
              />
            </FormDialogContent>
          </Dialog>

          <Dialog open={openAttendance} onOpenChange={setOpenAttendance}>
            <FormDialogContent
              icon={UserCheck}
              title="Control de asistencia"
              description="Marque la asistencia de los participantes inscritos."
              className="sm:max-w-2xl"
            >
              <AddCourseAttendanceForm
                initialData={course}
                onClose={() => setOpenAttendance(false)}
              />
            </FormDialogContent>
          </Dialog>
        </>
      )}

      {course && selectedCompany?.slug && attendanceList && (
        <DownloadCourseCertificatesDialog
          open={openCertificates}
          onOpenChange={setOpenCertificates}
          course={course}
          company={selectedCompany.slug}
          focusDni={certificateFocusDni}
          employees={attendanceList.map((attendanceItem) => ({
            dni: attendanceItem.employee_dni,
            first_name: attendanceItem.employee.first_name,
            last_name: attendanceItem.employee.last_name,
          }))}
        />
      )}
    </ContentLayout>
  );
};

export default ShowCourse;
