import axiosInstance from "@/lib/axios";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { notifyError } from "@/lib/notify-error";

interface EmployeeSelected {
  dni: string;
  first_name: string;
  last_name: string;
}

interface CourseAttendaceData {
  company: string;
  course_id: string;
  employees_list: {
    addedEmployees: EmployeeSelected[];
    removedEmployees: EmployeeSelected[];
    training_group_ids?: number[];
  };
}

export const useCreateCourseAttendance = () => {
  const queryClient = useQueryClient();
  const createMutation = useMutation({
    mutationFn: async (data: CourseAttendaceData) => {
      await axiosInstance.post(
        `/general/${data.company}/create-attendance/${data.course_id}`,
        data.employees_list,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        },
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["course-attendance-stats"] });
      queryClient.invalidateQueries({ queryKey: ["course-by-id"] });
      queryClient.invalidateQueries({ queryKey: ["department-courses"] });
      queryClient.invalidateQueries({
        queryKey: ["enrollment-status-by-course"],
      });
      queryClient.invalidateQueries({
        queryKey: ["sms-course-attendance-list"],
      });
      queryClient.invalidateQueries({ queryKey: ["employees-course"] });
      queryClient.invalidateQueries({ queryKey: ["calendar-events"] });

      toast.success("Participantes actualizados", {
        description: "La lista de participantes ha sido actualizada.",
      });
    },
    onError: (error) => {
      notifyError(error, { action: "actualizar los participantes" });
    },
  });
  return {
    createCourseAttendance: createMutation,
  };
};

export const useMarkCourseAttendance = () => {
  const queryClient = useQueryClient();
  const markAttendanceMutation = useMutation({
    mutationFn: async ({
      company,
      course_id,
      employees_list,
    }: CourseAttendaceData) => {
      await axiosInstance.patch(
        `/general/${company}/course/${course_id}/mark-attendance`,
        employees_list,
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["course-attendance-stats"] });
      queryClient.invalidateQueries({
        queryKey: ["sms-course-attendance-list"],
      });
      queryClient.invalidateQueries({ queryKey: ["course-by-id"] });
      queryClient.invalidateQueries({ queryKey: ["department-courses"] });
      queryClient.invalidateQueries({ queryKey: ["employees-course"] });
      queryClient.invalidateQueries({ queryKey: ["sms-training"] });
      queryClient.invalidateQueries({ queryKey: ["sms-training-expiring"] });
      queryClient.invalidateQueries({ queryKey: ["course-exam-attendance"] });
      queryClient.invalidateQueries({
        queryKey: ["employee-training-profile"],
      });
      toast.success("Asistencia actualizada", {
        description: "La asistencia ha sido actualizada correctamente.",
      });
    },
    onError: (error) => {
      notifyError(error, { action: "actualizar la asistencia" });
    },
  });
  return {
    markCourseAttendance: markAttendanceMutation,
  };
};
