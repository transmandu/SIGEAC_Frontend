"use client";

import LoadingPage from "@/components/misc/LoadingPage";
import { useAuth } from "@/contexts/AuthContext";
import { useCompanyStore } from "@/stores/CompanyStore";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo } from "react";

const AERO_PURCHASE_ROLES = ["ANALISTA_COMPRAS", "JEFE_COMPRAS"];
const GENERAL_PURCHASE_ROLES = ["ASISTENTE_COMPRAS"];

export default function GeneralRequisitionsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();
  const { selectedCompany } = useCompanyStore();
  const router = useRouter();
  const params = useParams<{ company?: string; order_number?: string }>();

  const companySlug = selectedCompany?.slug ?? params.company ?? "";
  const orderNumber = params.order_number;

  const { isPurchaseOnly, redirectPath } = useMemo(() => {
    const roles = (user?.roles ?? []).map((role) => role.name);

    if (roles.includes("SUPERUSER")) {
      return { isPurchaseOnly: false, redirectPath: null };
    }

    const hasAeroPurchase = roles.some((role) =>
      AERO_PURCHASE_ROLES.includes(role),
    );
    const hasGeneralPurchase = roles.some((role) =>
      GENERAL_PURCHASE_ROLES.includes(role),
    );

    if (!hasAeroPurchase && !hasGeneralPurchase) {
      return { isPurchaseOnly: false, redirectPath: null };
    }

    if (!companySlug || !selectedCompany) {
      return { isPurchaseOnly: true, redirectPath: null };
    }

    const suffix = orderNumber ? `/${encodeURIComponent(orderNumber)}` : "";

    if (hasAeroPurchase && selectedCompany.isOMAC) {
      return {
        isPurchaseOnly: true,
        redirectPath: `/${companySlug}/compras/requisiciones${suffix}`,
      };
    }

    if (hasGeneralPurchase) {
      return {
        isPurchaseOnly: true,
        redirectPath: `/${companySlug}/compras/requisiciones_generales${suffix}`,
      };
    }

    return {
      isPurchaseOnly: true,
      redirectPath: `/${companySlug}/dashboard`,
    };
  }, [user?.roles, companySlug, selectedCompany, orderNumber]);

  useEffect(() => {
    if (loading || !redirectPath) return;

    const search = typeof window !== "undefined" ? window.location.search : "";
    router.replace(`${redirectPath}${search}`);
  }, [loading, redirectPath, router]);

  if (loading) return <LoadingPage />;

  if (isPurchaseOnly) return <LoadingPage />;

  return <>{children}</>;
}
