"use client";

import { useParams } from "next/navigation";
import { Loader2 } from "lucide-react";

import { SmsPortalView } from "@/app/[company]/general/reporte/_components/SmsPortalView";
import { GuestContentLayout } from "@/components/layout/GuestContentLayout";
import { useIsOmac } from "@/hooks/sistema/useIsOmac";
import { useRedirectAuthenticatedSms } from "./_components/useRedirectAuthenticatedSms";

const SMSPage = () => {
  const params = useParams();
  const company = params.company as string;
  const { isCheckingSession, isRedirecting } = useRedirectAuthenticatedSms(
    company,
    company ? `/${company}/general/reporte/pagina_de_sms` : null,
  );
  const { data: isOMAC, isLoading: isOMACLoading } = useIsOmac(company);

  if (isCheckingSession || isRedirecting || isOMACLoading) {
    return (
      <GuestContentLayout title="Seguridad Operacional SMS">
        <div className="flex h-[70vh] w-full flex-col items-center justify-center">
          <Loader2 className="size-12 origin-center animate-spin text-primary sm:size-20" />
        </div>
      </GuestContentLayout>
    );
  }

  return (
    <GuestContentLayout title="Seguridad Operacional SMS">
      <SmsPortalView
        company={company}
        isOMAC={Boolean(isOMAC)}
        mode="public"
      />
    </GuestContentLayout>
  );
};

export default SMSPage;
