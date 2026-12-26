"use client";

import { useRef, useState } from "react";
import { useParams } from "next/navigation";
import { FileCheck, GraduationCap, Save, X } from "lucide-react";

import { useUpdateSMSCertificate } from "@/actions/sms/certificates/actions";
import { type CertificateColumn } from "@/app/[company]/general/cursos/certificados/columns";
import { FormDialogFooter } from "@/components/dialogs/shared/FormDialogContent";
import {
  PanelSection,
  PanelStaticLabel,
} from "@/components/forms/PanelSection";
import { CourseCombobox } from "@/components/forms/general/cursos/_components/CourseCombobox";
import { CourseEmployeeCombobox } from "@/components/forms/general/cursos/_components/CourseEmployeeCombobox";
import { DateField } from "@/components/misc/DateField";
import { DialogButton } from "@/components/misc/DialogButton";
import { useCanManageCourses } from "@/hooks/helpers/useCanManageCourses";
import {
  useGetEmployeesList,
  useGetSMSCoursesList,
} from "@/hooks/sms/useGetCertificates";
import { cn } from "@/lib/utils";

interface EditCertificateFormProps {
  onClose: () => void;
  certificate: CertificateColumn;
}

const EditCertificateForm = ({
  onClose,
  certificate,
}: EditCertificateFormProps) => {
  const params = useParams();
  const companySlug = params.company as string;
  const canManage = useCanManageCourses();

  const { data: courses, isLoading: isLoadingCourses } =
    useGetSMSCoursesList(companySlug);
  const { data: employees, isLoading: isLoadingEmployees } =
    useGetEmployeesList(companySlug);
  const { mutateAsync: updateCertificate, isPending } =
    useUpdateSMSCertificate();

  const isDataLoading = isLoadingCourses || isLoadingEmployees;

  const [selectedDni, setSelectedDni] = useState(
    certificate.employee?.dni || "",
  );
  const [selectedCourseId, setSelectedCourseId] = useState(
    certificate.course?.id?.toString() || "",
  );
  const [completionDate, setCompletionDate] = useState(
    certificate.completion_date?.slice(0, 10) || "",
  );
  const [replacementFile, setReplacementFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedCourseId || !completionDate || !selectedDni) return;

    const formData = new FormData();
    formData.append("course_id", selectedCourseId);
    formData.append("completion_date", completionDate);
    formData.append("employee_dni", selectedDni);

    if (replacementFile) {
      formData.append("document", replacementFile);
    }

    try {
      await updateCertificate({
        company: companySlug,
        id: certificate.id,
        data: formData,
      });
      onClose();
    } catch {
      // El error ya se notifica en useUpdateSMSCertificate.
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <PanelSection icon={GraduationCap} title="Datos del certificado" compact>
        <div className="space-y-4">
          {canManage && (
            <div className="space-y-1.5">
              <PanelStaticLabel>Empleado *</PanelStaticLabel>
              <CourseEmployeeCombobox
                value={selectedDni}
                onChange={setSelectedDni}
                employees={employees}
                loading={isDataLoading}
              />
            </div>
          )}

          <div className="space-y-1.5">
            <PanelStaticLabel>Curso / Capacitación *</PanelStaticLabel>
            <CourseCombobox
              value={selectedCourseId}
              onChange={setSelectedCourseId}
              courses={courses}
              loading={isDataLoading}
              placeholder="Seleccione el curso"
            />
          </div>

          <div className="space-y-1.5">
            <PanelStaticLabel>Fecha de carga *</PanelStaticLabel>
            <DateField
              value={completionDate}
              onChange={setCompletionDate}
              clearable={false}
            />
          </div>

          <div className="space-y-1.5">
            <PanelStaticLabel>Reemplazar archivo (opcional)</PanelStaticLabel>
            <div
              onClick={() => fileInputRef.current?.click()}
              className={cn(
                "flex h-24 w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 text-center transition-colors",
                replacementFile
                  ? "border-emerald-500/50 bg-emerald-500/5"
                  : "border-slate-300 bg-background hover:border-primary/40 hover:bg-muted/30 dark:border-slate-700",
              )}
            >
              {replacementFile ? (
                <div className="flex w-full flex-col items-center gap-1.5">
                  <FileCheck className="size-6 text-emerald-600 dark:text-emerald-400" />
                  <div className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-background px-2.5 py-0.5 text-xs font-medium text-foreground">
                    <span className="truncate">{replacementFile.name}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setReplacementFile(null);
                        if (fileInputRef.current) {
                          fileInputRef.current.value = "";
                        }
                      }}
                      aria-label="Conservar archivo actual"
                      className="inline-flex size-4 shrink-0 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    >
                      <X className="size-3" />
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <FileCheck className="mb-1 size-6 text-muted-foreground" />
                  <p className="max-w-full truncate text-xs font-medium text-muted-foreground">
                    Se conserva el archivo actual (haga clic para reemplazar)
                  </p>
                </>
              )}
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                accept=".pdf,.jpg,.jpeg,.png,.webp"
                onChange={(e) =>
                  setReplacementFile(e.target.files?.[0] ?? null)
                }
              />
            </div>
          </div>
        </div>
      </PanelSection>

      <FormDialogFooter className="-mx-4 sm:-mx-6">
        <DialogButton
          tone="cancel"
          onClick={onClose}
          disabled={isPending || isDataLoading}
        >
          Cancelar
        </DialogButton>
        <DialogButton
          type="submit"
          tone="primary"
          icon={<Save className="size-4" />}
          busy={isPending}
          disabled={
            isDataLoading ||
            !selectedCourseId ||
            !completionDate ||
            !selectedDni
          }
          className="min-w-36"
        >
          Guardar cambios
        </DialogButton>
      </FormDialogFooter>
    </form>
  );
};

export default EditCertificateForm;
