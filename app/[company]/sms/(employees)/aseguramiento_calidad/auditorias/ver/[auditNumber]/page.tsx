"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Loader2 } from "lucide-react";

import { ContentLayout } from "@/components/layout/ContentLayout";
import { Button } from "@/components/ui/button";
import { AuditDetail } from "@/app/[company]/sms/(employees)/aseguramiento_calidad/auditorias/_components/audit-detail";
import { useGetAuditByNumber } from "@/hooks/sms/audits/useGetAuditByNumber";
import { useCompanyStore } from "@/stores/CompanyStore";

const VerAuditoriaPage = () => {
  const params = useParams();
  const { selectedCompany } = useCompanyStore();
  const company = selectedCompany?.slug;
  const auditNumber = params.auditNumber as string;

  const { data: audit, isLoading } = useGetAuditByNumber(company, auditNumber);

  if (isLoading) {
    return (
      <ContentLayout title="Detalle de Auditoría">
        <div className="flex items-center justify-center py-20">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      </ContentLayout>
    );
  }

  if (!audit) {
    return (
      <ContentLayout title="Detalle de Auditoría">
        <div className="flex flex-col items-center justify-center gap-3 py-20 text-center">
          <p className="text-sm text-muted-foreground">
            No se encontró la auditoría.
          </p>
          <Button variant="outline" asChild>
            <Link href={`/${company}/sms/aseguramiento_calidad/auditorias`}>
              Volver a auditorías
            </Link>
          </Button>
        </div>
      </ContentLayout>
    );
  }

  return (
    <ContentLayout title="Detalle de Auditoría">
      <AuditDetail audit={audit} />
    </ContentLayout>
  );
};

export default VerAuditoriaPage;
