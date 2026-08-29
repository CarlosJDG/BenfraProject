import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isValidDocumentId, normalizeDocumentId } from "@/lib/identity";
import {
  ensureStudentPortal,
  findStudentsByDocument,
  isStudentPortalAccessEnabled,
} from "@/lib/student-portal";

function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

function normalizePhone(value: string) {
  return value.replace(/\D/g, "");
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      ci?: string;
      email?: string;
      phoneWhatsapp?: string;
    };

    const documentId = body.ci?.trim();
    if (!documentId || !isValidDocumentId(documentId)) {
      return NextResponse.json({ error: "Ingresa un documento válido." }, { status: 400 });
    }

    const email = body.email ? normalizeEmail(body.email) : "";
    const phone = body.phoneWhatsapp ? normalizePhone(body.phoneWhatsapp) : "";

    if (!email && !phone) {
      return NextResponse.json(
        { error: "Ingresa el correo o WhatsApp registrado en la academia." },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();
    const matches = await findStudentsByDocument(supabase, documentId);
    if (!matches.length) {
      return NextResponse.json(
        { error: "No encontramos ese documento. Verifica el número o contacta a dirección." },
        { status: 404 }
      );
    }

    const portal = await ensureStudentPortal(supabase, documentId);
    if (!portal) {
      return NextResponse.json({ error: "No se pudo verificar la cuenta." }, { status: 500 });
    }

    if (!isStudentPortalAccessEnabled(portal)) {
      return NextResponse.json(
        { error: "Tu acceso al portal está suspendido. Contacta a dirección académica." },
        { status: 403 }
      );
    }

    const storedEmail = portal.email ? normalizeEmail(portal.email) : "";
    const storedPhone = normalizePhone(
      portal.phone_whatsapp ?? matches[0].phone_whatsapp ?? ""
    );

    const emailOk = email && storedEmail && email === storedEmail;
    const phoneOk = phone && storedPhone && phone === storedPhone;

    if (!emailOk && !phoneOk) {
      return NextResponse.json(
        {
          error:
            "Los datos no coinciden con los registrados. Verifica correo/WhatsApp o contacta a dirección académica.",
        },
        { status: 403 }
      );
    }

    const normalized = normalizeDocumentId(documentId);
    await supabase
      .from("student_portal")
      .update({ pin_hash: null })
      .eq("ci_normalized", normalized);

    return NextResponse.json({
      ok: true,
      message: "PIN restablecido. Ingresa con tu documento y configura un PIN nuevo.",
    });
  } catch {
    return NextResponse.json({ error: "Servicio no disponible." }, { status: 503 });
  }
}
