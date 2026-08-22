import { redirect } from "next/navigation";

export default async function ImprimirInformeRedirect({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(`/api/reports/${id}/pdf`);
}
