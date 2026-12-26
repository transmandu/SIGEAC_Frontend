"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { startOfDay } from "date-fns";
import {
  ClipboardPenLine,
  Download,
  Eye,
  FileText,
  GraduationCap,
  Lock,
  LockOpen,
  Trash2,
  UserCheck,
  Users,
} from "lucide-react";

import {
  useDeleteCourse,
  useFinishCourse,
  useReopenCourse,
} from "@/actions/general/cursos/actions";
import { CoursesRowActions } from "@/app/[company]/general/cursos/_components/CoursesRowActions";
import { ConfirmActionDialog } from "@/components/dialogs/shared/ConfirmActionDialog";
import { ConfirmDeleteDialog } from "@/components/dialogs/shared/ConfirmDeleteDialog";
import { FormDialogContent } from "@/components/dialogs/shared/FormDialogContent";
import { PdfEndpointPreviewDialog } from "@/components/dialogs/shared/PdfEndpointPreviewDialog";
import { AddCourseAttendanceForm } from "@/components/forms/aerolinea/sms/AddCourseAtendanceForm";
import { AddToCourseForm } from "@/components/forms/aerolinea/sms/AddToCourseForm";
import { CreateCourseForm } from "@/components/forms/aerolinea/sms/CreateCourseForm";
import { isCourseClosedStatus } from "@/lib/cursos/statuses";
import { companyNow, parseCalendarDate } from "@/lib/date";
import { useCompanyStore } from "@/stores/CompanyStore";
import { Dialog } from "@/components/ui/dialog";
import { Course } from "@/types";

const CourseDropdownActions = ({ course }: { course: Course }) => {
  const router = useRouter();
  const { selectedCompany } = useCompanyStore();
  const { deleteCourse } = useDeleteCourse();
  const { finishCourse } = useFinishCourse();
  const { reopenCourse } = useReopenCourse();

  const [openEdit, setOpenEdit] = useState(false);
  const [openDelete, setOpenDelete] = useState(false);
  const [openAdd, setOpenAdd] = useState(false);
  const [openStatus, setOpenStatus] = useState(false);
  const [openAttendance, setOpenAttendance] = useState(false);
  const [openReopen, setOpenReopen] = useState(false);
  const [openDocument, setOpenDocument] = useState(false);

  const hasLibraryDocument = Boolean(course.library_document_id);
  const libraryDocumentEndpoint = selectedCompany?.slug
    ? `/${selectedCompany.slug}/library/documents/${course.library_document_id}/download`
    : "";

  const isClosed = isCourseClosedStatus(course.status);
  const today = startOfDay(companyNow());
  const courseEndDate = parseCalendarDate(course.end_date);
  const canFinish = Boolean(
    courseEndDate && courseEndDate <= today && !isClosed,
  );

  const handleDelete = async () => {
    await deleteCourse.mutateAsync({
      id: course.id.toString(),
      company: selectedCompany!.slug,
    });
  };

  const handleCloseCourse = async () => {
    await finishCourse.mutateAsync({
      id: course.id.toString(),
      company: selectedCompany!.slug,
    });
  };

  const handleReopenCourse = async () => {
    await reopenCourse.mutateAsync({
      id: course.id.toString(),
      company: selectedCompany!.slug,
    });
  };

  return (
    <>
      <div data-tour="cursos-actions">
        <CoursesRowActions
          label={`Acciones del curso ${course.name}`}
          actions={[
            {
              label: "Ver detalle",
              icon: Eye,
              tone: "blue",
              onSelect: () =>
                router.push(
                  `/${selectedCompany?.slug}/general/cursos/${course.id}`,
                ),
            },
            {
              label: isClosed ? "Ver exámenes" : "Gestionar exámenes",
              icon: FileText,
              onSelect: () =>
                router.push(
                  `/${selectedCompany?.slug}/general/cursos/${course.id}/examenes`,
                ),
            },
            {
              label: "Ver documento",
              icon: Download,
              tone: "blue",
              hidden: !hasLibraryDocument || !libraryDocumentEndpoint,
              onSelect: () => setOpenDocument(true),
            },
            {
              label: "Editar curso",
              icon: ClipboardPenLine,
              tone: "blue",
              hidden: isClosed,
              onSelect: () => setOpenEdit(true),
            },
            {
              label: "Participantes",
              icon: Users,
              hidden: isClosed,
              onSelect: () => setOpenAdd(true),
            },
            {
              label: "Asistencia",
              icon: UserCheck,
              hidden: isClosed,
              onSelect: () => setOpenAttendance(true),
            },
            {
              label: "Finalizar curso",
              icon: Lock,
              hidden: !canFinish,
              onSelect: () => setOpenStatus(true),
            },
            {
              label: "Reabrir curso",
              icon: LockOpen,
              tone: "blue",
              hidden: !isClosed,
              onSelect: () => setOpenReopen(true),
            },
            {
              label: "Eliminar curso",
              icon: Trash2,
              tone: "red",
              hidden: isClosed,
              onSelect: () => setOpenDelete(true),
            },
          ]}
        />
      </div>

      {/* Editar curso */}
      <Dialog open={openEdit} onOpenChange={setOpenEdit}>
        <FormDialogContent
          icon={GraduationCap}
          title="Editar curso"
          description="Actualice los datos, fechas, duración o documento del curso."
          className="sm:max-w-2xl"
        >
          <CreateCourseForm
            onClose={() => setOpenEdit(false)}
            isEditing
            initialData={course}
          />
        </FormDialogContent>
      </Dialog>

      {/* Participantes */}
      <Dialog open={openAdd} onOpenChange={setOpenAdd}>
        <FormDialogContent
          icon={Users}
          title="Participantes del curso"
          description="Agregue o retire personas inscritas en este curso."
          className="sm:max-w-2xl"
        >
          <AddToCourseForm
            initialData={course}
            onClose={() => setOpenAdd(false)}
          />
        </FormDialogContent>
      </Dialog>

      {/* Asistencia */}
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

      {/* Confirmar eliminación */}
      <ConfirmDeleteDialog
        open={openDelete}
        onOpenChange={setOpenDelete}
        title="Eliminar curso"
        entityName={course.name}
        warning="Se eliminará por completo el curso seleccionado y sus registros asociados."
        isPending={deleteCourse.isPending}
        onConfirm={handleDelete}
      />

      {/* Confirmar finalización */}
      <ConfirmActionDialog
        open={openStatus}
        onOpenChange={setOpenStatus}
        tone="amber"
        icon={Lock}
        title="Finalizar curso"
        entityName={course.name}
        confirmLabel="Finalizar curso"
        isPending={finishCourse.isPending}
        onConfirm={handleCloseCourse}
      >
        El curso pasará a estado Cerrado y ya no admitirá cambios en
        inscripciones ni asistencia.
      </ConfirmActionDialog>

      {/* Confirmar reapertura */}
      <ConfirmActionDialog
        open={openReopen}
        onOpenChange={setOpenReopen}
        tone="primary"
        icon={LockOpen}
        title="Reabrir curso"
        entityName={course.name}
        confirmLabel="Reabrir curso"
        isPending={reopenCourse.isPending}
        onConfirm={handleReopenCourse}
      >
        El curso volverá a estado Abierto y podrá editarse nuevamente.
      </ConfirmActionDialog>

      {/* Documento asociado */}
      {hasLibraryDocument && libraryDocumentEndpoint && (
        <PdfEndpointPreviewDialog
          open={openDocument}
          onOpenChange={setOpenDocument}
          endpoint={libraryDocumentEndpoint}
          fileName={`curso_${course.id}`}
          title="Documento asociado al curso"
          description="Revise el documento de la biblioteca digital asociado a este curso antes de descargarlo."
        />
      )}
    </>
  );
};

export default CourseDropdownActions;
