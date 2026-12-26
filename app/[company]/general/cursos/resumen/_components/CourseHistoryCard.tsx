"use client";

import { format } from "date-fns";
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  Eye,
  FileBadge,
  FileText,
  XCircle,
} from "lucide-react";

import { TagBadge } from "@/components/misc/TagBadge";
import { formatCalendarDate } from "@/lib/date";
import {
  getCertificateUrl,
  getExamDocumentUrl,
  getItemDate,
  type CourseSummary,
  type PreviewDoc,
} from "./training-summary";

interface CourseHistoryCardProps {
  course: CourseSummary;
  companySlug?: string;
  onPreview: (doc: PreviewDoc) => void;
}

export function CourseHistoryCard({
  course,
  companySlug,
  onPreview,
}: CourseHistoryCardProps) {
  return (
    <article className="overflow-hidden rounded-xl border border-slate-200/90 bg-white dark:border-slate-700/60 dark:bg-slate-900/50">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 bg-muted/30 px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <BookOpen className="size-4 shrink-0 text-primary" />
          <h3 className="truncate text-sm font-semibold text-foreground">
            {course.name}
          </h3>
        </div>

        {course.date && (
          <span className="inline-flex items-center gap-1 text-xs tabular-nums text-muted-foreground">
            <Calendar className="size-3.5" />
            {format(course.date, "dd/MM/yyyy")}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 p-4 xl:grid-cols-2">
        {/* Certificados */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h4 className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
              <FileBadge className="size-3.5 text-amber-500" />
              Certificados
            </h4>
            <span className="text-xs font-medium tabular-nums text-muted-foreground">
              {course.certificates.length}
            </span>
          </div>

          {course.certificates.length > 0 ? (
            <div className="space-y-2">
              {course.certificates.map((cert: any, index: number) => {
                const issueDate = getItemDate(cert);
                const certificateUrl = getCertificateUrl(
                  companySlug,
                  cert.document,
                );

                return (
                  <div
                    key={cert.id || index}
                    className="flex items-start justify-between gap-3 rounded-lg border border-border/60 bg-muted/20 p-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="truncate text-sm font-medium text-foreground">
                        {cert.name || cert.course_name || "Certificado"}
                      </p>
                      <p className="text-xs tabular-nums text-muted-foreground">
                        Emisión:{" "}
                        {issueDate ? format(issueDate, "dd/MM/yyyy") : "—"}
                      </p>
                      {cert.expiration_date && (
                        <TagBadge tone="slate">
                          Expira{" "}
                          {formatCalendarDate(cert.expiration_date, "date")}
                        </TagBadge>
                      )}
                    </div>

                    {certificateUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          onPreview({
                            endpoint: certificateUrl,
                            fileName: `certificado_${cert.id ?? index}`,
                            title:
                              cert.name ||
                              cert.course_name ||
                              "Certificado del curso",
                          })
                        }
                        className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-slate-300/80 bg-background px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-primary dark:border-slate-700"
                      >
                        <Eye className="size-3.5" />
                        Ver
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="rounded-lg border border-dashed border-border/70 px-3 py-4 text-center text-xs text-muted-foreground">
              Sin certificados registrados.
            </p>
          )}
        </div>

        {/* Exámenes */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h4 className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
              <FileText className="size-3.5 text-primary" />
              Exámenes
            </h4>
            <span className="text-xs font-medium tabular-nums text-muted-foreground">
              {course.exams.length}
            </span>
          </div>

          {course.exams.length > 0 ? (
            <div className="space-y-2">
              {course.exams.map((exam: any, index: number) => {
                const examDocumentUrl = getExamDocumentUrl(
                  companySlug,
                  exam.document_path,
                );

                return (
                  <div
                    key={exam.id || index}
                    className="flex items-start justify-between gap-3 rounded-lg border border-border/60 bg-muted/20 p-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="truncate text-sm font-medium text-foreground">
                        {exam.exam_name ||
                          exam.name ||
                          exam.courseExam?.name ||
                          exam.exam?.name ||
                          "Examen"}
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs text-muted-foreground">
                          Nota:{" "}
                          <span className="font-semibold tabular-nums text-foreground">
                            {exam.score ?? "—"}
                          </span>
                        </span>
                        {exam.approved ? (
                          <TagBadge tone="emerald" icon={CheckCircle2}>
                            Aprobado
                          </TagBadge>
                        ) : (
                          <TagBadge tone="rose" icon={XCircle}>
                            Reprobado
                          </TagBadge>
                        )}
                      </div>
                    </div>

                    {examDocumentUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          onPreview({
                            endpoint: examDocumentUrl,
                            fileName: `examen_${exam.id ?? index}`,
                            title:
                              exam.exam_name ||
                              exam.name ||
                              exam.courseExam?.name ||
                              "Examen del curso",
                          })
                        }
                        className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-slate-300/80 bg-background px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-primary dark:border-slate-700"
                      >
                        <Eye className="size-3.5" />
                        Ver
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="rounded-lg border border-dashed border-border/70 px-3 py-4 text-center text-xs text-muted-foreground">
              Sin exámenes registrados.
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
