import { redirect } from "next/navigation";
import { canAccessReport } from "@/lib/report-access";
import {
  buildReportPdfFilename,
  generateReportPdf,
  pdfResponse,
} from "@/lib/generate-report-pdf";
import { getReportPrintData } from "@/lib/report-print-data";
import { createClient } from "@/lib/supabase/server";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  const allowed = await canAccessReport(supabase, id, user.id, profile?.role);
  if (!allowed) redirect(profile?.role === "director" ? "/director" : "/profesor");

  const data = await getReportPrintData(supabase, id);
  if (!data) redirect(profile?.role === "director" ? "/director" : "/profesor/informes");

  const buffer = generateReportPdf(data);
  const filename = buildReportPdfFilename(data, false);
  return pdfResponse(buffer, filename);
}
