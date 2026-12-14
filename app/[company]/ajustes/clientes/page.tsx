"use client";

import LoadingPage from "@/components/misc/LoadingPage";
import { useCompanyStore } from "@/stores/CompanyStore";
import { AeronauticalClientsView } from "./_components/AeronauticalClientsView";
import { AirlineClientsView } from "./_components/AirlineClientsView";

const ClientsPage = () => {
  const { selectedCompany } = useCompanyStore();

  if (!selectedCompany) return <LoadingPage title="Clientes" />;

  return selectedCompany.isOMAC ? (
    <AeronauticalClientsView />
  ) : (
    <AirlineClientsView />
  );
};

export default ClientsPage;
