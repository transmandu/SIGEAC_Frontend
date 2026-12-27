"use client";

import { useMemo } from "react";
import { useParams } from "next/navigation";

import { ContentLayout } from "@/components/layout/ContentLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { TagBadge } from "@/components/misc/TagBadge";
import { useAuth } from "@/contexts/AuthContext";
import { useCompanyStore } from "@/stores/CompanyStore";
import { resolveInventoryProfile } from "./_lib/resolve-inventory-profile";
import { NonOmacInventoryView } from "./_non_omac/NonOmacInventoryView";
import { OmacInventoryView } from "./_omac/OmacInventoryView";
import { PurchaseTrailSplitView } from "./_shared/PurchaseTrailSplitView";
import { SearchAcrossLocationsDialog } from "./_shared/SearchAcrossLocationsDialog";

export default function GeneralInventoryPage() {
  const params = useParams();
  const routeCompany = (params.company as string) ?? "";
  const { user, loading: authLoading } = useAuth();
  const { selectedCompany, selectedStation } = useCompanyStore();

  const userRoles = useMemo(
    () => user?.roles?.map((r) => r.name) ?? [],
    [user?.roles],
  );

  const isCompanyReady =
    !authLoading &&
    Boolean(selectedCompany) &&
    Boolean(selectedStation) &&
    selectedCompany?.slug?.toLowerCase() === routeCompany.toLowerCase();

  const profile = useMemo(
    () => resolveInventoryProfile(Boolean(selectedCompany?.isOMAC), userRoles),
    [selectedCompany?.isOMAC, userRoles],
  );

  return (
    <PurchaseTrailSplitView capabilities={profile.capabilities}>
      <ContentLayout
        title="Inventario"
        loading={!isCompanyReady}
        loadingProgress={{
          completed:
            Number(!authLoading) +
            Number(
              Boolean(
                selectedCompany &&
                  selectedStation &&
                  selectedCompany.slug.toLowerCase() ===
                    routeCompany.toLowerCase(),
              ),
            ),
          total: 2,
        }}
        loadingLabel="Cargando inventario de la sede..."
      >
        <div className="flex flex-col gap-6">
          <PageHeader />

          <div className="flex flex-col gap-3 border-b pb-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                  Inventario de artículos
                </h1>
                <TagBadge tone="sky">{profile.badgeLabel}</TagBadge>
              </div>
              <p className="text-sm text-muted-foreground">
                {profile.description}
              </p>
            </div>

            {isCompanyReady && profile.capabilities.canSearchAcrossLocations && (
              <div className="shrink-0">
                <SearchAcrossLocationsDialog
                  simpleAvailabilityOnly={
                    profile.capabilities.showSimpleAvailabilityOnly
                  }
                />
              </div>
            )}
          </div>

          {isCompanyReady &&
            (profile.scope === "omac" ? (
              <OmacInventoryView profile={profile} />
            ) : (
              <NonOmacInventoryView profile={profile} />
            ))}
        </div>
      </ContentLayout>
    </PurchaseTrailSplitView>
  );
}
