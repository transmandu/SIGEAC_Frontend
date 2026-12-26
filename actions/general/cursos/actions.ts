import axiosInstance from "@/lib/axios";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { notifyError } from "@/lib/notify-error";
import type { CourseExamImport } from "@/types";
import type { AxiosProgressEvent } from "axios";

interface CourseData {
  company: string;
  location_id: string;
  course: {
    description: string;
    /** Fecha de calendario en formato "yyyy-MM-dd". */
    start_date: string;
    end_date: string;
    start_time: string;
    end_time: string;
    course_type: string;
    hours?: number;
    instructor?: string;
    training_group_ids?: number[];
    document?: File;
    library_folder_paths?: string[];
  };
}

interface updateCourseData {
  company: string;
  id: string;
  data: {
    description: string;
    instructor?: string;
    course_type: string;
    /** Fecha de calendario en formato "yyyy-MM-dd". */
    start_date: string;
    end_date: string;
    start_time: string;
    end_time: string;
    hours: number;
    document?: File;
    library_folder_paths?: string[];
  };
}

export const useCreateCourse = () => {
  const queryClient = useQueryClient();
  const createMutation = useMutation({
    mutationFn: async ({ company, location_id, course }: CourseData) => {
      await axiosInstance.post(
        `/general/${company}/${location_id}/create-course`,
        course,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        },
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["department-courses"] });
      queryClient.invalidateQueries({ queryKey: ["course-stats"] });
      queryClient.invalidateQueries({
        queryKey: ["courses-by-status-date-range"],
      });
      queryClient.invalidateQueries({ queryKey: ["sms-training-expiring"] });
      queryClient.invalidateQueries({ queryKey: ["calendar-events"] });
      queryClient.invalidateQueries({ queryKey: ["sms-courses-list"] });
      toast.success("Curso creado", {
        description: "El curso ha sido creado correctamente.",
      });
    },
    onError: (error) => {
      notifyError(error, { action: "crear el curso" });
    },
  });
  return {
    createCourse: createMutation,
  };
};

export const useDeleteCourse = () => {
  const queryClient = useQueryClient();
  const deleteMutation = useMutation({
    mutationFn: async ({
      company,
      id,
    }: {
      company: string | null;
      id: string;
    }) => {
      await axiosInstance.delete(`/general/${company}/delete-course/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["department-courses"] });
      queryClient.invalidateQueries({ queryKey: ["course-by-id"] });
      queryClient.invalidateQueries({ queryKey: ["course-stats"] });
      queryClient.invalidateQueries({
        queryKey: ["courses-by-status-date-range"],
      });
      queryClient.invalidateQueries({ queryKey: ["sms-training-expiring"] });
      queryClient.invalidateQueries({ queryKey: ["calendar-events"] });
      queryClient.invalidateQueries({ queryKey: ["sms-courses-list"] });
      queryClient.invalidateQueries({ queryKey: ["sms-training"] });
      queryClient.invalidateQueries({
        queryKey: ["employee-training-profile"],
      });
      queryClient.invalidateQueries({ queryKey: ["sms-certificates"] });
      toast.success("Curso eliminado", {
        description: "El curso ha sido eliminado correctamente.",
      });
    },
    onError: (e) => {
      notifyError(e, { action: "eliminar el curso" });
    },
  });

  return {
    deleteCourse: deleteMutation,
  };
};

export const useFinishCourse = () => {
  const queryClient = useQueryClient();
  const deleteMutation = useMutation({
    mutationFn: async ({ company, id }: { company: string; id: string }) => {
      await axiosInstance.patch(`/general/${company}/finish-course/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["department-courses"] });
      queryClient.invalidateQueries({ queryKey: ["course-by-id"] });
      queryClient.invalidateQueries({ queryKey: ["course-stats"] });
      queryClient.invalidateQueries({
        queryKey: ["courses-by-status-date-range"],
      });
      queryClient.invalidateQueries({ queryKey: ["sms-training-expiring"] });
      queryClient.invalidateQueries({ queryKey: ["calendar-events"] });
      toast.success("Curso finalizado", {
        description: "El curso ha sido finalizado correctamente.",
      });
    },
    onError: (e) => {
      notifyError(e, { action: "finalizar el curso" });
    },
  });

  return {
    finishCourse: deleteMutation,
  };
};

export const useReopenCourse = () => {
  const queryClient = useQueryClient();
  const reopenMutation = useMutation({
    mutationFn: async ({ company, id }: { company: string; id: string }) => {
      await axiosInstance.patch(`/general/${company}/reopen-course/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["department-courses"] });
      queryClient.invalidateQueries({ queryKey: ["course-by-id"] });
      queryClient.invalidateQueries({ queryKey: ["course-stats"] });
      queryClient.invalidateQueries({
        queryKey: ["courses-by-status-date-range"],
      });
      queryClient.invalidateQueries({ queryKey: ["sms-training-expiring"] });
      queryClient.invalidateQueries({ queryKey: ["calendar-events"] });
      toast.success("Curso reabierto", {
        description: "El curso ha sido reabierto correctamente.",
      });
    },
    onError: (error) => {
      notifyError(error, { action: "reabrir el curso" });
    },
  });

  return {
    reopenCourse: reopenMutation,
  };
};

export const useUpdateCourse = () => {
  const queryClient = useQueryClient();
  const updateMutation = useMutation({
    mutationFn: async ({ data, company, id }: updateCourseData) => {
      // Sin archivo se conserva el PATCH de siempre; con archivo, multipart no
      // admite PATCH real: se envía POST y Laravel lo reinterpreta con _method.
      if (!data.document) {
        const response = await axiosInstance.patch(
          `/general/${company}/update-course/${id}`,
          data,
        );
        return response.data;
      }

      const formData = new FormData();
      formData.append("_method", "PATCH");
      formData.append("description", data.description);
      formData.append("course_type", data.course_type);
      formData.append("start_date", data.start_date);
      formData.append("end_date", data.end_date);
      formData.append("start_time", data.start_time);
      formData.append("end_time", data.end_time);
      formData.append("hours", String(data.hours));
      if (data.instructor) formData.append("instructor", data.instructor);
      formData.append("document", data.document);
      (data.library_folder_paths ?? []).forEach((path) =>
        formData.append("library_folder_paths[]", path),
      );

      const response = await axiosInstance.post(
        `/general/${company}/update-course/${id}`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        },
      );
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["department-courses"] });
      queryClient.invalidateQueries({ queryKey: ["course-by-id"] });
      queryClient.invalidateQueries({ queryKey: ["course-stats"] });
      queryClient.invalidateQueries({
        queryKey: ["courses-by-status-date-range"],
      });
      queryClient.invalidateQueries({ queryKey: ["calendar-events"] });
      queryClient.invalidateQueries({ queryKey: ["sms-courses-list"] });
      toast.success("Curso actualizado", {
        description: "El curso ha sido actualizado correctamente.",
      });
    },
    onError: (error) => {
      notifyError(error, { action: "actualizar el curso" });
    },
  });
  return {
    updateCourse: updateMutation,
  };
};

interface UpdateCourseCalendarData {
  company: string;
  id: string;
  data: {
    start_date: string;
    end_date: string;
    start_time: string;
    end_time: string;
  };
}

export const useUpdateCourseCalendar = () => {
  const queryClient = useQueryClient();
  const updateMutation = useMutation({
    mutationFn: async ({ company, id, data }: UpdateCourseCalendarData) => {
      const response = await axiosInstance.patch(
        `/general/${company}/update-course-calendar/${id}`,
        data,
      );
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["calendar-events"] });
      queryClient.invalidateQueries({ queryKey: ["department-courses"] });
      queryClient.invalidateQueries({ queryKey: ["course-by-id"] });
      queryClient.invalidateQueries({ queryKey: ["course-stats"] });
      queryClient.invalidateQueries({
        queryKey: ["courses-by-status-date-range"],
      });
      toast.success("Curso reprogramado", {
        description: "Las fechas del curso se actualizaron correctamente.",
      });
    },
    onError: (error) => {
      notifyError(error, { action: "reprogramar el curso" });
    },
  });

  return {
    updateCourseCalendar: updateMutation,
  };
};

export const useCreateCourseExam = () => {
  const queryClient = useQueryClient();
  const createMutation = useMutation({
    mutationFn: async ({
      company,
      course_id,
      data,
    }: {
      company: string;
      course_id: string;
      data: { name: string; description: string; exam_date: string | Date };
    }) => {
      await axiosInstance.post(
        `/general/${company}/course/${course_id}/create-exam`,
        data,
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["course-exams"] });
      queryClient.invalidateQueries({ queryKey: ["course-exam-documents"] });
      toast.success("Examen creado", {
        description: "El examen ha sido creado correctamente.",
      });
    },
    onError: (error) => {
      notifyError(error, { action: "crear el examen" });
    },
  });
  return {
    createCourseExam: createMutation,
  };
};

export const useDeleteCourseExam = () => {
  const queryClient = useQueryClient();
  const deleteMutation = useMutation({
    mutationFn: async ({ company, id }: { company: string; id: string }) => {
      await axiosInstance.delete(`/general/${company}/course-exam/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["course-exams"] });
      queryClient.invalidateQueries({ queryKey: ["course-exam-attendance"] });
      queryClient.invalidateQueries({ queryKey: ["course-exam-documents"] });
      queryClient.invalidateQueries({
        queryKey: ["employee-training-profile"],
      });
      toast.success("Examen eliminado", {
        description: "El examen ha sido eliminado correctamente.",
      });
    },
    onError: (error) => {
      notifyError(error, { action: "eliminar el examen" });
    },
  });
  return {
    deleteCourseExam: deleteMutation,
  };
};

export const useUpdateCourseExamResult = () => {
  const queryClient = useQueryClient();
  const updateMutation = useMutation({
    mutationFn: async ({
      company,
      id,
      exam_id,
      employee_dni,
      data,
    }: {
      company: string;
      id?: string;
      exam_id: string;
      employee_dni: string;
      data: FormData;
    }) => {
      let attendanceId = id;

      if (!attendanceId) {
        const registerData = new FormData();
        registerData.append("employees[]", employee_dni);

        await axiosInstance.post(
          `/general/${company}/course-exam/${exam_id}/register-attendance`,
          registerData,
          {
            headers: {
              "Content-Type": "multipart/form-data",
            },
          },
        );

        const { data: attendanceList } = await axiosInstance.get(
          `/general/${company}/course-exam/${exam_id}/attendance`,
        );

        const createdAttendance = attendanceList.find(
          (attendance: { employee_dni: string }) =>
            attendance.employee_dni === employee_dni,
        );

        if (!createdAttendance?.id) {
          throw new Error("No se pudo registrar el participante en el examen.");
        }

        attendanceId = createdAttendance.id.toString();
      }

      await axiosInstance.post(
        `/general/${company}/course-exam-attendance/${attendanceId}/result`,
        data,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        },
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["course-exam-attendance"] });
      queryClient.invalidateQueries({ queryKey: ["course-exam-documents"] });
      queryClient.invalidateQueries({
        queryKey: ["sms-course-attendance-list"],
      });
      queryClient.invalidateQueries({
        queryKey: ["employee-training-profile"],
      });
      toast.success("Resultado guardado", {
        description: "El resultado se ha guardado correctamente.",
      });
    },
    onError: (error) => {
      notifyError(error, { action: "guardar el resultado" });
    },
  });
  return {
    updateCourseExamResult: updateMutation,
  };
};

// --- CARGAR LOTE DE EXÁMENES ---
// Sube varios documentos nombrados `dni_nombre_apellido` y los asigna a los
// empleados inscritos. Igual que en certificados, el backend procesa el lote
// en la misma petición y devuelve el balance final.
export const useBulkCreateCourseExams = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      company,
      exam_id,
      data,
      onUploadProgress,
    }: {
      company: string;
      exam_id: string;
      data: FormData;
      onUploadProgress?: (event: AxiosProgressEvent) => void;
    }) => {
      const response = await axiosInstance.post<{ data: CourseExamImport }>(
        `/general/${company}/course-exam/${exam_id}/bulk-attendance`,
        data,
        {
          headers: { "Content-Type": "multipart/form-data" },
          onUploadProgress,
        },
      );

      return response.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["course-exam-attendance"] });
      queryClient.invalidateQueries({ queryKey: ["course-exams"] });
      queryClient.invalidateQueries({ queryKey: ["course-exam-documents"] });
      queryClient.invalidateQueries({
        queryKey: ["employee-training-profile"],
      });
    },
    onError: (error) => {
      notifyError(error, { action: "subir el lote de exámenes" });
    },
  });
};
