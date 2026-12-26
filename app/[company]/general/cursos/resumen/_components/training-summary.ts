import { parseCalendarDate } from "@/lib/date";

export interface PreviewDoc {
  endpoint: string;
  fileName: string;
  title: string;
}

export interface CourseSummary {
  key: string;
  name: string;
  date: Date | null;
  certificates: any[];
  exams: any[];
}

export const formatDni = (dni: string, dniType?: string | null) =>
  dniType ? `${dniType}-${dni}` : `C.I. ${dni}`;

const getFirstValue = (source: any, paths: string[]) => {
  for (const path of paths) {
    const value = path
      .split(".")
      .reduce((current, key) => current?.[key], source);

    if (value !== undefined && value !== null && value !== "") {
      return value;
    }
  }
  return undefined;
};

const toValidDate = (value: any) => parseCalendarDate(value) ?? null;

const getCourseKey = (item: any, fallback: string) =>
  String(
    getFirstValue(item, [
      "course_id",
      "course.id",
      "courseExam.course_id",
      "courseExam.course.id",
      "exam.course_id",
      "exam.course.id",
      "course_name",
      "course.name",
      "courseExam.course.name",
      "exam.course.name",
    ]) || fallback,
  );

const getCourseName = (item: any, fallback = "Curso no especificado") =>
  getFirstValue(item, [
    "course_name",
    "course.name",
    "courseExam.course.name",
    "exam.course.name",
  ]) || fallback;

export const getItemDate = (item: any) =>
  toValidDate(
    getFirstValue(item, [
      "completion_date",
      "issue_date",
      "exam_date",
      "course.end_date",
      "courseExam.exam_date",
      "courseExam.course.end_date",
      "exam.exam_date",
      "created_at",
    ]),
  );

/** Codificación base64url segura para rutas UTF-8 (acentos, ñ, etc.). */
const encodeBase64Url = (value: string): string => {
  try {
    const bytes = new TextEncoder().encode(value);
    let binary = "";
    for (let i = 0; i < bytes.length; i += 1) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary)
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");
  } catch {
    return "";
  }
};

export const getCertificateUrl = (
  companySlug: string | undefined,
  document?: string | null,
) => {
  if (!companySlug || !document) return null;
  const encoded = encodeBase64Url(document);
  return encoded ? `/${companySlug}/sms/certificates/serve/${encoded}` : null;
};

export const getExamDocumentUrl = (
  companySlug: string | undefined,
  documentPath?: string | null,
) => {
  if (!companySlug || !documentPath) return null;
  const normalizedPath = documentPath.replace(/^\/+/, "");
  const encoded = encodeBase64Url(normalizedPath);
  return encoded
    ? `/general/${companySlug}/course-exam-attendance/document/${encoded}`
    : null;
};

export const buildCourseSummaries = (profile: any): CourseSummary[] => {
  const courses = new Map<string, CourseSummary>();

  const ensureCourse = (item: any, fallback: string) => {
    const key = getCourseKey(item, fallback);
    const date = getItemDate(item);
    const existing = courses.get(key);

    if (existing) {
      if (date && (!existing.date || date > existing.date)) {
        existing.date = date;
      }
      return existing;
    }

    const course: CourseSummary = {
      key,
      name: getCourseName(item),
      date,
      certificates: [],
      exams: [],
    };

    courses.set(key, course);
    return course;
  };

  const attendedCourses: any[] = Array.isArray(profile)
    ? []
    : profile?.courses || [];
  const certificates: any[] = Array.isArray(profile)
    ? []
    : profile?.certificates || [];
  const exams: any[] = Array.isArray(profile) ? profile : profile?.exams || [];

  attendedCourses.forEach((courseAttendance: any, index: number) => {
    ensureCourse(courseAttendance, `course-${index}`);
  });

  certificates.forEach((certificate: any, index: number) => {
    ensureCourse(certificate, `certificate-${index}`).certificates.push(
      certificate,
    );
  });

  exams.forEach((exam: any, index: number) => {
    const course = ensureCourse(exam, `exam-${index}`);
    course.exams.push(exam);

    if (course.name === "Curso no especificado") {
      course.name = getCourseName(
        exam,
        exam.exam_name || "Curso no especificado",
      );
    }
  });

  return Array.from(courses.values()).sort((a, b) => {
    const dateA = a.date?.getTime() ?? 0;
    const dateB = b.date?.getTime() ?? 0;
    return dateB - dateA;
  });
};
