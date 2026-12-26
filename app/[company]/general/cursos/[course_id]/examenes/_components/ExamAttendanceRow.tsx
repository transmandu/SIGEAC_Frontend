"use client";

import { useRef, useState } from "react";
import {
  CheckCheck,
  Eye,
  FileCheck2,
  Loader2,
  Save,
  UploadCloud,
  X,
} from "lucide-react";

import { useUpdateCourseExamResult } from "@/actions/general/cursos/actions";
import { ParticipantAvatar } from "@/app/[company]/general/cursos/_components/ParticipantAvatar";
import { PdfEndpointPreviewDialog } from "@/components/dialogs/shared/PdfEndpointPreviewDialog";
import { fieldClass } from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import { TagBadge } from "@/components/misc/TagBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { getExamDocumentUrl } from "@/lib/cursos/exam-documents";
import { fullName as personName } from "@/lib/person-name";
import { cn } from "@/lib/utils";

const formatDni = (dni: string, dniType?: string | null) =>
  dniType ? `${dniType}-${dni}` : `C.I. ${dni}`;

const isTruthyFlag = (value: boolean | number | null | undefined) =>
  value === true || value === 1;

interface ExamAttendanceRowProps {
  attendance: any;
  company: string;
  examId: string;
  readOnly?: boolean;
}

export function ExamAttendanceRow({
  attendance,
  company,
  examId,
  readOnly = false,
}: ExamAttendanceRowProps) {
  const initialScore =
    attendance.score === null || attendance.score === undefined
      ? ""
      : String(attendance.score);

  const [score, setScore] = useState(initialScore);
  const [approved, setApproved] = useState(
    attendance.approved !== undefined && attendance.approved !== null
      ? isTruthyFlag(attendance.approved)
      : true,
  );
  const [file, setFile] = useState<File | null>(null);
  const [previewDoc, setPreviewDoc] = useState<{
    endpoint: string;
    fileName: string;
    title: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const { updateCourseExamResult } = useUpdateCourseExamResult();

  const employee = attendance.employee ?? {};
  const firstName = employee.first_name ?? "Empleado";
  const lastName = employee.last_name ?? "";
  const employeeName =
    personName(employee) || `${firstName} ${lastName}`.trim();
  const dni = String(attendance.employee_dni ?? employee.dni ?? "—");
  const scoreInputId = `score-${dni.replace(/[^a-zA-Z0-9_-]/g, "")}`;

  const isAttended = isTruthyFlag(attendance.attended);
  const canEdit = !readOnly && isAttended;

  const documentEndpoint = getExamDocumentUrl(
    company,
    attendance.document_path,
  );

  const handleSave = () => {
    const formData = new FormData();
    formData.append("_method", "PATCH");
    if (score !== "") formData.append("score", score.toString());
    formData.append("approved", approved ? "1" : "0");
    formData.append("exam_id", examId);
    formData.append("employee_dni", attendance.employee_dni);
    if (attendance.course_attendance_id) {
      formData.append(
        "course_attendance_id",
        attendance.course_attendance_id.toString(),
      );
    }
    if (file && isAttended) formData.append("document", file);

    updateCourseExamResult.mutate(
      {
        company,
        id: attendance.exam_attendance_id?.toString(),
        exam_id: examId,
        employee_dni: attendance.employee_dni,
        data: formData,
      },
      {
        onSuccess: () => {
          setFile(null);
          if (fileInputRef.current) fileInputRef.current.value = "";
        },
      },
    );
  };

  const clearFile = () => {
    setFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <>
      <li className="grid gap-4 px-5 py-3.5 transition-colors hover:bg-muted/30 lg:grid-cols-[minmax(0,1.7fr)_120px_110px_120px_minmax(0,1.25fr)_116px] lg:items-center lg:gap-3">
        {/* Empleado */}
        <div className="flex min-w-0 items-center gap-3">
          <ParticipantAvatar employee={employee} />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-700 dark:text-slate-200">
              {employeeName}
            </p>
            <p className="text-xs tabular-nums text-muted-foreground">
              {formatDni(dni, employee.dni_type)}
            </p>
          </div>
        </div>

        {/* Asistencia */}
        <div className="flex items-center justify-between gap-3 lg:justify-center">
          <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground lg:hidden">
            Asistencia
          </span>
          {isAttended ? (
            <TagBadge tone="emerald" icon={CheckCheck}>
              Asistió
            </TagBadge>
          ) : (
            <TagBadge tone="rose" icon={X}>
              No asistió
            </TagBadge>
          )}
        </div>

        {/* Calificación */}
        <div className="flex items-center justify-between gap-3 lg:justify-center">
          <label
            htmlFor={scoreInputId}
            className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground lg:hidden"
          >
            Calificación
          </label>
          <Input
            id={scoreInputId}
            type="text"
            inputMode="decimal"
            placeholder="Ej.: 85"
            className={cn(
              fieldClass,
              "h-9 w-24 text-center tabular-nums max-sm:h-10 max-sm:text-base",
            )}
            value={score}
            disabled={!canEdit}
            onChange={(event) => {
              const cleaned = event.target.value.replace(/[^0-9.]/g, "");
              setScore(cleaned);
            }}
            aria-label={`Calificación de ${employeeName}`}
          />
        </div>

        {/* Aprobado */}
        <div className="flex items-center justify-between gap-3 lg:justify-center">
          <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground lg:hidden">
            Aprobado
          </span>
          <div className="flex items-center gap-2">
            <Switch
              checked={approved}
              disabled={!canEdit}
              onCheckedChange={setApproved}
              aria-label={`Marcar como aprobado a ${employeeName}`}
            />
            <span
              className={cn(
                "w-5 text-xs font-medium",
                approved
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-muted-foreground",
              )}
            >
              {approved ? "Sí" : "No"}
            </span>
          </div>
        </div>

        {/* Documento */}
        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground lg:hidden">
            Documento
          </span>

          {!isAttended ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <TagBadge tone="amber">No habilitado</TagBadge>
              <span className="text-xs text-muted-foreground">
                No asistió al curso
              </span>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              {file ? (
                <span className="inline-flex max-w-44 items-center gap-1.5 rounded-md border border-primary/25 bg-primary/5 px-2 py-1 text-xs font-medium text-foreground">
                  <FileCheck2 className="size-3.5 shrink-0 text-primary" />
                  <span className="truncate">{file.name}</span>
                  <button
                    type="button"
                    disabled={!canEdit}
                    onClick={clearFile}
                    aria-label="Quitar archivo seleccionado"
                    className="inline-flex size-4 shrink-0 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <X className="size-3" />
                  </button>
                </span>
              ) : documentEndpoint ? (
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-primary transition-colors hover:text-primary/80 hover:underline"
                  onClick={() =>
                    setPreviewDoc({
                      endpoint: documentEndpoint,
                      fileName: `examen_${attendance.employee_dni}`,
                      title: `Examen - ${employeeName}`,
                    })
                  }
                >
                  <Eye className="size-3.5 shrink-0" />
                  Ver adjunto
                </button>
              ) : (
                <span className="text-xs text-muted-foreground">
                  Sin documento
                </span>
              )}

              {canEdit && (
                <>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,.webp"
                    className="hidden"
                    onChange={(event) =>
                      setFile(event.target.files?.[0] || null)
                    }
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-slate-300/80 bg-background px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-primary focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-hidden dark:border-slate-700"
                  >
                    <UploadCloud className="size-3.5" />
                    {file
                      ? "Cambiar"
                      : documentEndpoint
                        ? "Reemplazar"
                        : "Subir"}
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {/* Acción */}
        <div className="flex items-center justify-end lg:justify-center">
          {canEdit ? (
            <Button
              type="button"
              size="sm"
              disabled={updateCourseExamResult.isPending}
              onClick={handleSave}
              className="h-8 w-full gap-1.5 px-3 text-xs max-sm:h-9 lg:w-auto"
            >
              {updateCourseExamResult.isPending ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Save className="size-3.5" />
              )}
              Guardar
            </Button>
          ) : (
            <span className="text-xs text-muted-foreground">
              {readOnly ? "Solo lectura" : "—"}
            </span>
          )}
        </div>
      </li>

      {previewDoc && (
        <PdfEndpointPreviewDialog
          open={!!previewDoc}
          onOpenChange={(value) => {
            if (!value) setPreviewDoc(null);
          }}
          endpoint={previewDoc.endpoint}
          fileName={previewDoc.fileName}
          title={previewDoc.title}
          description="Revise el examen antes de descargarlo."
        />
      )}
    </>
  );
}
