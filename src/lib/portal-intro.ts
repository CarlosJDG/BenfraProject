export type PortalIntroId = "director" | "profesor" | "estudiante";

/** Video completo (archivo original) */
export const INTRO_VIDEO_SRC = "/videos/intro-benfra.mp4";

/** Clip cuadrado del escudo para el círculo del login */
export const LOGO_CIRCLE_VIDEO_SRC = "/videos/logo-circle.mp4";

export const PORTAL_INTROS: Record<
  PortalIntroId,
  { videoSrc: string; loginHref: string; label: string }
> = {
  director: {
    videoSrc: INTRO_VIDEO_SRC,
    loginHref: "/login/director",
    label: "Dirección académica",
  },
  profesor: {
    videoSrc: INTRO_VIDEO_SRC,
    loginHref: "/login/profesor",
    label: "Portal docente",
  },
  estudiante: {
    videoSrc: INTRO_VIDEO_SRC,
    loginHref: "/estudiante/login",
    label: "Portal estudiante",
  },
};

/** @deprecated usar director | profesor | estudiante */
export type LegacyPortalIntroId = "personal" | "estudiante";

/** Duración del splash si el video no está disponible (segundos) */
export const INTRO_FALLBACK_SECONDS = 4;
