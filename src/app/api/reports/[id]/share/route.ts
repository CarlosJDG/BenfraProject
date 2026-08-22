import { randomBytes } from "crypto";
import { NextResponse } from "next/server";
import { friendlyDbError } from "@/lib/db-errors";
import { getAppBaseUrl } from "@/lib/whatsapp";
import { createClient } from "@/lib/supabase/server";

const SHARE_DAYS = 7;

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "director") {
    return NextResponse.json({ error: "Solo el director" }, { status: 403 });
  }

  const { data: report } = await supabase.from("reports").select("id").eq("id", id).single();
  if (!report) {
    return NextResponse.json({ error: "Informe no encontrado" }, { status: 404 });
  }

  const token = randomBytes(24).toString("hex");
  const expires = new Date();
  expires.setDate(expires.getDate() + SHARE_DAYS);

  const { error } = await supabase
    .from("reports")
    .update({
      share_token: token,
      share_token_expires: expires.toISOString(),
    })
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: friendlyDbError(error.message) }, { status: 500 });
  }

  const baseUrl = getAppBaseUrl();
  const downloadUrl = `${baseUrl}/api/compartir/${token}/informe.pdf`;

  return NextResponse.json({
    downloadUrl,
    expires_at: expires.toISOString(),
  });
}
