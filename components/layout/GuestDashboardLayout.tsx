"use client";

import { cn } from "@/lib/utils";
import { useGuestSidebarToggle } from "@/hooks/helpers/use-guest-sidebar-toggle";
import { useStoreHydrated } from "@/hooks/helpers/use-store";
import { GuestSidebar } from "./GuestSidebar";
import { GuestNavbar } from "./GuestNavbar";
import Footer from "./Footer";
import { PageTitleProvider } from "@/contexts/PageTitleContext";

export default function GuestDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const isOpen = useGuestSidebarToggle((state) => state.isOpen);
  const hydrated = useStoreHydrated(useGuestSidebarToggle);

  return (
    <PageTitleProvider>
      <GuestSidebar />

      <main
        className={cn(
          "min-h-[calc(100dvh-56px)]",
          hydrated && "transition-[margin-left] ease-in-out duration-300",
          isOpen === false ? "lg:ml-22.5" : "lg:ml-72",
        )}
      >
        <GuestNavbar />
        {children}
      </main>

      <footer
        className={cn(
          hydrated && "transition-[margin-left] ease-in-out duration-300",
          isOpen === false ? "lg:ml-22.5" : "lg:ml-72",
        )}
      >
        <Footer />
      </footer>
    </PageTitleProvider>
  );
}
