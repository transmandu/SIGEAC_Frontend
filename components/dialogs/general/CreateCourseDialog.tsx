"use client";

import { useEffect } from "react";
import { GraduationCap, Plus } from "lucide-react";

import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { FormDialogContent } from "@/components/dialogs/shared/FormDialogContent";
import { ActionTriggerButton } from "@/components/misc/ActionTriggerButton";
import { CreateCourseForm } from "@/components/forms/aerolinea/sms/CreateCourseForm";
import { useActionDialog } from "@/hooks/helpers/use-action-dialog";
import { useTourContext } from "@/components/tour/TourProvider";
import { cursosCrearSteps } from "@/components/tour/steps/general/cursos/cursos/crear";
import { Course } from "@/types";

interface FormProps {
  title: string;
  initialData?: Course;
  isEditing?: boolean;
}

export default function CreateCourseDialog({
  title,
  isEditing,
  initialData,
}: FormProps) {
  const [open, setOpen] = useActionDialog("crear-curso");
  const { registerTour, unregisterTour } = useTourContext();

  useEffect(() => {
    if (open) {
      registerTour("cursos-crear", "Crear Cursos", cursosCrearSteps);
      return () => unregisterTour("cursos-crear");
    }
  }, [registerTour, unregisterTour, open]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <ActionTriggerButton
          onClick={() => setOpen(true)}
          data-tour="cursos-create-trigger"
        >
          <Plus className="mr-2 h-4 w-4" />
          {title}
        </ActionTriggerButton>
      </DialogTrigger>

      <FormDialogContent
        icon={GraduationCap}
        title={isEditing ? "Editar curso" : "Crear curso"}
        description={
          isEditing
            ? "Actualice los datos, fechas, duración o documento asociado al curso."
            : "Configure el tipo, horario, duración y grupos iniciales del curso."
        }
        className="sm:max-w-2xl"
        data-tour="cursos-create-dialog"
      >
        {isEditing && initialData ? (
          <CreateCourseForm
            isEditing
            initialData={initialData}
            onClose={() => setOpen(false)}
          />
        ) : (
          <CreateCourseForm onClose={() => setOpen(false)} />
        )}
      </FormDialogContent>
    </Dialog>
  );
}
