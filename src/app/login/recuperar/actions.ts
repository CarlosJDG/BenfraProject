"use server";

import { createClient } from "@/lib/supabase/server";
import { getAppUrl } from "@/lib/app-url";

export type StaffLoginState = { error: string } | { success: string } | null;

export async function requestStaffPasswordReset(
  _prev: StaffLoginState,
  formData: FormData
): Promise<StaffLoginState> {
  const role = formData.get("role");
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();

  if (role !== "director" && role !== "teacher") {
    return { error: "Portal no válido." };
  }

  if (!email) {
    return { error: "Ingresa tu correo electrónico." };
  }

  const supabase = await createClient();
  const redirectTo = `${getAppUrl()}/auth/callback?next=${encodeURIComponent("/auth/restablecer")}`;

  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });

  if (error) {
    return { error: "No se pudo enviar el correo. Verifica el email e intenta de nuevo." };
  }

  return {
    success:
      "Si ese correo está registrado, recibirás un enlace para restablecer tu contraseña. Revisa bandeja y spam.",
  };
}
