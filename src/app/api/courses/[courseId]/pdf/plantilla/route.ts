import { redirect } from "next/navigation";
import { canAccessCourseTemplate } from "@/lib/report-access";
import {
  buildReportPdfFilename,
  generateReportPdf,
  pdfResponse,
} from "@/lib/generate-report-pdf";
import { getBlankTemplatePrintData } from "@/lib/report-print-data";
import { createClient } from "@/lib/supabase/server";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ courseId: string }> }
) {
  const { courseId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login/profesor");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  const allowed = await canAccessCourseTemplate(
    supabase,
    courseId,
    user.id,
    profile?.role
  );
  if (!allowed) redirect(profile?.role === "director" ? "/director/grupos" : "/profesor/grupos");

  const data = await getBlankTemplatePrintData(supabase, courseId);
  if (!data) redirect(profile?.role === "director" ? "/director/grupos" : "/profesor/grupos");

  const buffer = generateReportPdf(data, { blankTemplate: true });
  const filename = buildReportPdfFilename(data, true);
  return pdfResponse(buffer, filename);
}
