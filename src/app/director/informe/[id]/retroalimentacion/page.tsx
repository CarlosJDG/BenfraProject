import { redirect } from "next/navigation";

export default async function RetroalimentacionRedirect({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ desde?: string }>;
}) {
  const { id } = await params;
  const { desde } = await searchParams;
  const q = desde ? `?tab=retroalimentacion&desde=${desde}` : "?tab=retroalimentacion";
  redirect(`/director/informe/${id}${q}`);
}
