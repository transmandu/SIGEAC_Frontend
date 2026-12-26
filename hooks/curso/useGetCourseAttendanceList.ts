import axiosInstance from "@/lib/axios";
import { Employee } from "@/types";
import { useQuery } from "@tanstack/react-query";

interface EmployeeData {
  id: string;
  first_name: string;
  last_name: string;
  dni: string;
  dni_type?: string | null;
  photo_url?: string | null;
}
interface AttendanceData {
  id: string;
  attended: Boolean;
  employee_dni: string;
  sms_activity_id: string;
  employee: EmployeeData;
}

const fetchAttendanceList = async ({
  company,
  course_id,
}: {
  company?: string;
  course_id: string;
}): Promise<AttendanceData[]> => {
  const { data } = await axiosInstance.get(
    `/general/${company}/course/${course_id}/attendance-list`,
  );
  return data;
};

export const useGetCourseAttendanceList = ({
  company,
  course_id,
}: {
  company?: string;
  course_id: string;
}) => {
  return useQuery<AttendanceData[], Error>({
    queryKey: ["sms-course-attendance-list", company, course_id],
    queryFn: () => fetchAttendanceList({ company, course_id }),
    staleTime: 1000 * 60 * 5,
    enabled: !!company && !!course_id,
  });
};
