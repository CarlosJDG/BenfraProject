import { NextResponse } from "next/server";
import { canAccessReport, canUploadReportScan } from "@/lib/report-access";
import { createClient } from "@/lib/supabase/server";

const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["application/pdf"]);

function sanitizeFileName(name: string): string {
  return name.replace(/[^\w.\-() ]+/g, "_").slice(0, 120);
}

async function getAuthContext() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  return { supabase, user, role: profile?.role as "director" | "teacher" | undefined };
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const { supabase, user, role } = ctx;
  const allowed = await canAccessReport(supabase, id, user.id, role);
  if (!allowed) return NextResponse.json({ error: "Sin acceso" }, { status: 403 });

  const { data: report } = await supabase
    .from("reports")
    .select("scan_storage_path, scan_original_name")
    .eq("id", id)
    .single();

  if (!report?.scan_storage_path) {
    const origin = new URL(_request.url).origin;
    const backPath =
      role === "director"
        ? `/director/informe/${id}?tab=documentos`
        : `/profesor/informe/${id}`;
    return NextResponse.redirect(new URL(backPath, origin), 302);
  }

  const { data: signed, error } = await supabase.storage
    .from("report-scans")
    .createSignedUrl(report.scan_storage_path, 120);

  if (error || !signed?.signedUrl) {
    return NextResponse.json({ error: error?.message ?? "No se pudo abrir el archivo" }, { status: 500 });
  }

  return NextResponse.redirect(signed.signedUrl);
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const { supabase, user, role } = ctx;
  const canUpload = await canUploadReportScan(supabase, id, user.id, role);
  if (!canUpload) {
    return NextResponse.json(
      { error: "Solo puedes subir archivos en borradores (profesor) o como director." },
      { status: 403 }
    );
  }

  const formData = await request.formData();
  const file = formData.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Archivo requerido" }, { status: 400 });
  }

  if (!ALLOWED_TYPES.has(file.type)) {
    return NextResponse.json(
      { error: "Solo se permiten archivos PDF." },
      { status: 400 }
    );
  }

  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "El archivo supera 10 MB." }, { status: 400 });
  }

  const { data: existing } = await supabase
    .from("reports")
    .select("scan_storage_path")
    .eq("id", id)
    .single();

  const safeName = sanitizeFileName(file.name || "informe.pdf");
  const storagePath = `reports/${id}/${Date.now()}-${safeName}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const { error: uploadError } = await supabase.storage
    .from("report-scans")
    .upload(storagePath, buffer, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    return NextResponse.json({ error: uploadError.message }, { status: 500 });
  }

  const { error: updateError } = await supabase
    .from("reports")
    .update({
      scan_storage_path: storagePath,
      scan_original_name: safeName,
      scan_uploaded_at: new Date().toISOString(),
      scan_uploaded_by: user.id,
    })
    .eq("id", id);

  if (updateError) {
    await supabase.storage.from("report-scans").remove([storagePath]);
    return NextResponse.json({ error: updateError.message }, { status: 500 });
  }

  if (existing?.scan_storage_path && existing.scan_storage_path !== storagePath) {
    await supabase.storage.from("report-scans").remove([existing.scan_storage_path]);
  }

  return NextResponse.json({
    ok: true,
    scan_original_name: safeName,
    scan_uploaded_at: new Date().toISOString(),
  });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const { supabase, user, role } = ctx;
  const canUpload = await canUploadReportScan(supabase, id, user.id, role);
  if (!canUpload) {
    return NextResponse.json({ error: "No puedes eliminar este adjunto." }, { status: 403 });
  }

  const { data: report } = await supabase
    .from("reports")
    .select("scan_storage_path")
    .eq("id", id)
    .single();

  if (report?.scan_storage_path) {
    await supabase.storage.from("report-scans").remove([report.scan_storage_path]);
  }

  const { error } = await supabase
    .from("reports")
    .update({
      scan_storage_path: null,
      scan_original_name: null,
      scan_uploaded_at: null,
      scan_uploaded_by: null,
    })
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
