import { createAdminClient } from "@/lib/supabase/admin";
import { normalizeEmail } from "@/lib/send-email";

export async function getProfileAuthEmail(userId: string): Promise<string | null> {
  try {
    const admin = createAdminClient();
    const { data, error } = await admin.auth.admin.getUserById(userId);
    if (error || !data.user?.email) return null;
    return normalizeEmail(data.user.email);
  } catch {
    return null;
  }
}

export async function getDirectorContact(): Promise<{ email: string | null; fullName: string }> {
  try {
    const admin = createAdminClient();
    const { data: director } = await admin
      .from("profiles")
      .select("id, full_name")
      .eq("role", "director")
      .limit(1)
      .maybeSingle();

    if (!director) {
      return { email: null, fullName: "Director" };
    }

    const email = await getProfileAuthEmail(director.id);
    return { email, fullName: director.full_name ?? "Director" };
  } catch {
    return { email: null, fullName: "Director" };
  }
}
