"use client";

import { useParams } from "next/navigation";
import { Loader2 } from "lucide-react";

import { SmsBulletinsView } from "@/app/[company]/general/reporte/_components/SmsBulletinsView";
import { useRedirectAuthenticatedSms } from "@/app/acceso_publico/[company]/sms/_components/useRedirectAuthenticatedSms";
import { GuestContentLayout } from "@/components/layout/GuestContentLayout";

export default function BulletinsSMSPage() {
  const params = useParams();
  const company = params.company as string;
  const { isCheckingSession, isRedirecting } = useRedirectAuthenticatedSms(
    company,
    company ? `/${company}/general/reporte/comunicados` : null,
  );

  if (isCheckingSession || isRedirecting) {
    return (
      <GuestContentLayout title="Boletines de SMS">
        <div className="flex h-[70vh] w-full items-center justify-center">
          <Loader2 className="size-12 origin-center animate-spin text-primary sm:size-20" />
        </div>
      </GuestContentLayout>
    );
  }

  return (
    <GuestContentLayout title="Boletines de SMS">
      <SmsBulletinsView company={company} mode="public" />
    </GuestContentLayout>
  );
}
