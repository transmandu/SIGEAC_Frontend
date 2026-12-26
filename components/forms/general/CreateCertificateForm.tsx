"use client";

import { useRef, useState } from "react";
import { useParams } from "next/navigation";
import {
  FileCheck,
  GraduationCap,
  Save,
  UploadCloud,
  User,
  X,
} from "lucide-react";

import { useCreateSMSCertificate } from "@/actions/sms/certificates/actions";
import { FormDialogFooter } from "@/components/dialogs/shared/FormDialogContent";
import {
  PanelSection,
  PanelStaticLabel,
} from "@/components/forms/PanelSection";
import { CourseCombobox } from "@/components/forms/general/cursos/_components/CourseCombobox";
import { CourseEmployeeCombobox } from "@/components/forms/general/cursos/_components/CourseEmployeeCombobox";
import { DialogButton } from "@/components/misc/DialogButton";
import { useAuth } from "@/contexts/AuthContext";
import { useCanManageCourses } from "@/hooks/helpers/useCanManageCourses";
import {
  useGetEmployeesList,
  useGetSMSCoursesList,
} from "@/hooks/sms/useGetCertificates";
import { companyNow, toCalendarPayload } from "@/lib/date";
import { fullName } from "@/lib/person-name";
import { cn } from "@/lib/utils";

interface CreateCertificateFormProps {
  onClose: () => void;
}

interface FieldErrors {
  employee_dni?: string;
  course_id?: string;
  document?: string;
}

export const CreateCertificateForm = ({
  onClose,
}: CreateCertificateFormProps) => {
  const params = useParams();
  const companySlug = params.company as string;
  const { user } = useAuth();
  const canManage = useCanManageCourses();

  const { data: courses, isLoading: loadingCourses } =
    useGetSMSCoursesList(companySlug);
  const { data: employees, isLoading: loadingEmployees } =
    useGetEmployeesList(companySlug);
  const { mutateAsync: createCertificate, isPending } =
    useCreateSMSCertificate();

  const isDataLoading = loadingCourses || (canManage && loadingEmployees);

  const [selectedDni, setSelectedDni] = useState("");
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const assignFile = (file: File | null) => {
    setSelectedFile(file);
    if (file) {
      setErrors((prev) => ({ ...prev, document: undefined }));
    }
    if (!file && fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const finalDni = canManage
      ? selectedDni
      : user?.employee?.find(
          (emp: { company?: string; dni?: string }) =>
            emp.company?.toLowerCase() === companySlug.toLowerCase(),
        )?.dni ||
        user?.employee?.[0]?.dni ||
        "";

    const nextErrors: FieldErrors = {};
    if (canManage && !finalDni) {
      nextErrors.employee_dni = "Debe seleccionar un empleado.";
    }
    if (!selectedCourseId) {
      nextErrors.course_id = "Debe seleccionar un curso.";
    }
    if (!selectedFile) {
      nextErrors.document = "Debe adjuntar el archivo del certificado.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const formData = new FormData();
    formData.append("course_id", selectedCourseId);
    formData.append(
      "completion_date",
      toCalendarPayload(companyNow()) ?? "",
    );
    formData.append("employee_dni", finalDni);
    formData.append("document", selectedFile as File);

    try {
      await createCertificate({
        company: companySlug,
        data: formData,
      });
      onClose();
    } catch {
      // El error ya se notifica en useCreateSMSCertificate.
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <PanelSection icon={GraduationCap} title="Datos del certificado" compact>
        <div className="space-y-4">
          {canManage ? (
            <div className="space-y-1.5" data-tour="cert-create-empleado">
              <PanelStaticLabel>Empleado *</PanelStaticLabel>
              <CourseEmployeeCombobox
                value={selectedDni}
                onChange={(dni) => {
                  setSelectedDni(dni);
                  setErrors((prev) => ({ ...prev, employee_dni: undefined }));
                }}
                employees={employees}
                loading={isDataLoading}
                invalid={Boolean(errors.employee_dni)}
              />
              {errors.employee_dni && (
                <p className="text-xs font-medium text-destructive">
                  {errors.employee_dni}
                </p>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-3 rounded-lg border border-border/60 bg-muted/30 p-3">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <User className="size-4" />
              </span>
              <div className="min-w-0 text-sm">
                <p className="text-xs text-muted-foreground">
                  Certificado para
                </p>
                <p className="truncate font-semibold text-foreground">
                  {fullName(user as any)}
                </p>
              </div>
            </div>
          )}

          <div className="space-y-1.5" data-tour="cert-create-curso">
            <PanelStaticLabel>Curso / Capacitación *</PanelStaticLabel>
            <CourseCombobox
              value={selectedCourseId}
              onChange={(value) => {
                setSelectedCourseId(value);
                setErrors((prev) => ({ ...prev, course_id: undefined }));
              }}
              courses={courses}
              loading={isDataLoading}
              invalid={Boolean(errors.course_id)}
              placeholder="Seleccione el curso realizado"
            />
            {errors.course_id && (
              <p className="text-xs font-medium text-destructive">
                {errors.course_id}
              </p>
            )}
          </div>

          <div className="space-y-1.5" data-tour="cert-create-archivo">
            <PanelStaticLabel>Documento *</PanelStaticLabel>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                setIsDragging(false);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const dropped = e.dataTransfer.files?.[0] ?? null;
                if (dropped) assignFile(dropped);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={cn(
                "flex h-32 w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 text-center transition-colors",
                isDragging
                  ? "border-primary bg-primary/5"
                  : selectedFile
                    ? "border-emerald-500/50 bg-emerald-500/5"
                    : errors.document
                      ? "border-destructive/60 bg-destructive/5"
                      : "border-slate-300 bg-background hover:border-primary/40 hover:bg-muted/30 dark:border-slate-700",
              )}
            >
              {selectedFile ? (
                <div className="flex w-full flex-col items-center gap-2">
                  <FileCheck className="size-7 text-emerald-600 dark:text-emerald-400" />
                  <div className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-background px-2.5 py-1 text-xs font-medium text-foreground">
                    <span className="truncate">{selectedFile.name}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        assignFile(null);
                      }}
                      aria-label="Quitar archivo"
                      className="inline-flex size-4 shrink-0 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    >
                      <X className="size-3" />
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <UploadCloud
                    className={cn(
                      "mb-2 size-7 transition-colors",
                      isDragging ? "text-primary" : "text-muted-foreground",
                    )}
                  />
                  <p className="text-xs font-medium text-foreground">
                    {isDragging
                      ? "Suelte el archivo aquí"
                      : "Arrastre el archivo o haga clic para seleccionarlo"}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    PDF, JPG, PNG o WebP (máx. 10 MB)
                  </p>
                </>
              )}
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                accept=".pdf,.jpg,.jpeg,.png,.webp"
                onChange={(e) => assignFile(e.target.files?.[0] ?? null)}
              />
            </div>
            {errors.document && (
              <p className="text-xs font-medium text-destructive">
                {errors.document}
              </p>
            )}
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
          disabled={isDataLoading}
          className="min-w-40"
          data-tour="cert-create-submit"
        >
          Guardar certificado
        </DialogButton>
      </FormDialogFooter>
    </form>
  );
};
