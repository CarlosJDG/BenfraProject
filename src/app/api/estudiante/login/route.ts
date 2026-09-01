import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isValidDocumentId, normalizeDocumentId } from "@/lib/identity";
import {
  createStudentSession,
  hashPin,
  verifyPin,
} from "@/lib/student-session";
import {
  ensureStudentPortal,
  findStudentsByDocument,
  isStudentPortalAccessEnabled,
} from "@/lib/student-portal";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { ci?: string; pin?: string; newPin?: string };
    const documentId = body.ci?.trim();
    if (!documentId) {
      return NextResponse.json({ error: "Ingresa tu documento de identidad." }, { status: 400 });
    }

    if (!isValidDocumentId(documentId)) {
      return NextResponse.json(
        { error: "Documento inválido. Usa cédula, pasaporte o ID (mín. 3 caracteres)." },
        { status: 400 }
      );
    }

    const normalized = normalizeDocumentId(documentId);

    const supabase = createAdminClient();
    const matches = await findStudentsByDocument(supabase, documentId);
    if (!matches.length) {
      return NextResponse.json(
        {
          error:
            "No encontramos tu documento en el sistema. Verifica el número o contacta a la academia.",
        },
        { status: 404 }
      );
    }

    const portal = await ensureStudentPortal(supabase, documentId);
    if (!portal) {
      return NextResponse.json({ error: "No se pudo iniciar el portal." }, { status: 500 });
    }

    if (!isStudentPortalAccessEnabled(portal)) {
      return NextResponse.json(
        {
          error:
            "Tu acceso al portal está suspendido. Contacta a dirección académica para más información.",
        },
        { status: 403 }
      );
    }

    if (!portal.pin_hash) {
      const newPin = body.newPin?.trim();
      if (!newPin || newPin.length < 4) {
        return NextResponse.json({
          needsPin: true,
          fullName: portal.full_name,
          message: "Configura un PIN de al menos 4 dígitos para tu primera entrada.",
        });
      }

      const pinHash = hashPin(newPin);
      await supabase
        .from("student_portal")
        .update({ pin_hash: pinHash })
        .eq("ci_normalized", normalized);

      const sessionToken = await createStudentSession(documentId);
      return NextResponse.json({ ok: true, fullName: portal.full_name, sessionToken });
    }

    const pin = body.pin?.trim();
    if (!pin || !verifyPin(pin, portal.pin_hash)) {
      return NextResponse.json({ error: "PIN incorrecto." }, { status: 401 });
    }

    const sessionToken = await createStudentSession(documentId);
    return NextResponse.json({ ok: true, fullName: portal.full_name, sessionToken });
  } catch {
    return NextResponse.json(
      { error: "Servicio no disponible. Verifica la configuración del servidor." },
      { status: 503 }
    );
  }
}
