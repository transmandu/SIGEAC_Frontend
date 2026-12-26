import { redirect } from "next/navigation";

export default async function LegacySmsCertificatesRedirect({
  params,
}: {
  params: Promise<{ company: string }>;
}) {
  const { company } = await params;
  redirect(`/${company}/general/cursos/certificados`);
}
