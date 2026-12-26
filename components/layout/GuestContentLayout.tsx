"use client";

import { useEffect, useLayoutEffect } from "react";

import { usePageTitle } from "@/contexts/PageTitleContext";
import { setPageTitle } from "@/lib/document-title";

interface ContentLayoutProps {
  title: string;
  children: React.ReactNode;
}

/**
 * El GuestNavbar vive en GuestDashboardLayout para que persista entre
 * navegaciones. Aquí solo se publica el título de la página.
 */
export function GuestContentLayout({ title, children }: ContentLayoutProps) {
  const { registerTitle } = usePageTitle();

  useLayoutEffect(() => registerTitle(title), [registerTitle, title]);

  // Sin cleanup: ver la nota en ContentLayout.
  useEffect(() => setPageTitle(title), [title]);

  return (
    <div className="mx-auto w-full max-w-[1600px] px-3 py-6 min-[22rem]:px-5 sm:px-8 lg:px-12">
      {children}
    </div>
  );
}
