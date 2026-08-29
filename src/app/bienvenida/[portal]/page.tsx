import { redirect } from "next/navigation";
import { PORTAL_INTROS, type PortalIntroId } from "@/lib/portal-intro";

/**
 * La intro a pantalla completa ya no se usa: el motion circular va en el login.
 * Esta ruta redirige por si quedó algún enlace antiguo.
 */
export default async function BienvenidaRedirectPage({
  params,
}: {
  params: Promise<{ portal: string }>;
}) {
  const { portal } = await params;
  const legacyMap: Record<string, string> = {
    personal: "/login/director",
    director: "/login/director",
    profesor: "/login/profesor",
    estudiante: "/estudiante/login",
  };
  redirect(legacyMap[portal] ?? PORTAL_INTROS[portal as PortalIntroId]?.loginHref ?? "/");
}
