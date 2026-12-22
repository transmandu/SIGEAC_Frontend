"use client";

import { ContentLayout } from "@/components/layout/ContentLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { useGetToolDispatches } from "@/hooks/mantenimiento/almacen/solicitudes/useGetToolDispatches";
import { columns } from "./columns";
import { DataTable } from "./data-table";

const ToolDispatchPage = () => {
  const {
    data: dispatches,
    isLoading,
    isFetching,
    isTransitioning,
    isError,
    refetch,
    status,
    setStatus,
    search,
    setSearch,
    nextPage,
    prevPage,
    hasNextPage,
    hasPrevPage,
    pageIndex,
    pageSize,
    setPageSize,
  } = useGetToolDispatches();

  return (
    <ContentLayout title="Salidas de Herramientas">
      <div className="flex flex-col gap-y-2">
        <PageHeader className="mb-4" />
        <DataTable
          columns={columns}
          data={dispatches ?? []}
          status={status}
          onStatusChange={setStatus}
          search={search}
          onSearchChange={setSearch}
          isFetching={isFetching}
          isLoading={isLoading}
          isTransitioning={isTransitioning}
          isError={isError}
          onRetry={() => refetch()}
          onNextPage={nextPage}
          onPrevPage={prevPage}
          hasNextPage={hasNextPage}
          hasPrevPage={hasPrevPage}
          pageIndex={pageIndex}
          pageSize={pageSize}
          onPageSizeChange={setPageSize}
        />
      </div>
    </ContentLayout>
  );
};

export default ToolDispatchPage;
