import ReportForm from "@/components/ReportForm";

export default async function VerInformePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ReportForm reportId={id} />;
}
