"use server";

import { createClient } from "@/lib/supabase/server";
import { getAppUrl } from "@/lib/app-url";
import { getT } from "@/lib/i18n/get-t";

export type StaffLoginState = { error: string } | { success: string } | null;

export async function requestStaffPasswordReset(
  _prev: StaffLoginState,
  formData: FormData
): Promise<StaffLoginState> {
  const t = await getT();
  const role = formData.get("role");
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();

  if (role !== "director" && role !== "teacher") {
    return { error: t("sweep.portalInvalid") };
  }

  if (!email) {
    return { error: t("sweep.enterEmail") };
  }

  const supabase = await createClient();
  const redirectTo = `${getAppUrl()}/auth/callback?next=${encodeURIComponent("/auth/restablecer")}`;

  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });

  if (error) {
    return { error: t("sweep.resetEmailFail") };
  }

  return {
    success: t("sweep.resetEmailSent"),
  };
}
