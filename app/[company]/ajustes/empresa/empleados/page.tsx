import { redirect } from "next/navigation";

/** Ruta heredada: la gestión de empleados pasó al módulo Recursos Humanos. */
export default async function LegacyEmployeesRedirectPage({
  params,
}: {
  params: Promise<{ company: string }>;
}) {
  const { company } = await params;
  redirect(`/${company}/recursos_humanos/empleados`);
}
