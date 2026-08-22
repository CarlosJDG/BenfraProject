export type PortalIntroId = "personal" | "estudiante";

/** Video completo (archivo original) */
export const INTRO_VIDEO_SRC = "/videos/intro-benfra.mp4";

/** Clip cuadrado del escudo para el círculo del login */
export const LOGO_CIRCLE_VIDEO_SRC = "/videos/logo-circle.mp4";

export const PORTAL_INTROS: Record<
  PortalIntroId,
  { videoSrc: string; loginHref: string; label: string }
> = {
  personal: {
    videoSrc: INTRO_VIDEO_SRC,
    loginHref: "/login",
    label: "Personal académico",
  },
  estudiante: {
    videoSrc: INTRO_VIDEO_SRC,
    loginHref: "/estudiante/login",
    label: "Portal estudiante",
  },
};

/** Duración del splash si el video no está disponible (segundos) */
export const INTRO_FALLBACK_SECONDS = 4;
