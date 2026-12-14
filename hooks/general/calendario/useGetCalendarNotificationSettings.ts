import { useQuery } from "@tanstack/react-query";
import axiosInstance from "@/lib/axios";
import { CalendarNotificationSetting } from "@/types";

export const useGetCalendarNotificationSettings = (company?: string) => {
  return useQuery<CalendarNotificationSetting[]>({
    queryKey: ["calendar-notification-settings", company],
    queryFn: async () => {
      const { data } = await axiosInstance.get(
        `/${company}/calendar-notification-settings`,
      );
      return data;
    },
    enabled: !!company,
    staleTime: 1000 * 60 * 2,
  });
};
