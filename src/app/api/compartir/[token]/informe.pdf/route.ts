import {
  buildReportPdfFilename,
  generateReportPdf,
  pdfResponse,
} from "@/lib/generate-report-pdf";
import { getReportPrintData } from "@/lib/report-print-data";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;

  let supabase;
  try {
    supabase = createAdminClient();
  } catch {
    return new Response("Servicio no disponible", { status: 503 });
  }

  const { data: report } = await supabase
    .from("reports")
    .select("id, share_token_expires")
    .eq("share_token", token)
    .maybeSingle();

  if (!report?.share_token_expires) {
    return new Response("Enlace no válido", { status: 404 });
  }

  if (new Date(report.share_token_expires) < new Date()) {
    return new Response("Este enlace expiró. Pide al director un nuevo enlace.", { status: 410 });
  }

  const data = await getReportPrintData(supabase, report.id);
  if (!data) {
    return new Response("Informe no encontrado", { status: 404 });
  }

  const buffer = generateReportPdf(data);
  const filename = buildReportPdfFilename(data, false);
  return pdfResponse(buffer, filename);
}
