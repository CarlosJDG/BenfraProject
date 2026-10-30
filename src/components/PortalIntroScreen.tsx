"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { INTRO_FALLBACK_SECONDS } from "@/lib/portal-intro";

type PortalIntroScreenProps = {
  videoSrc: string;
  loginHref: string;
  label: string;
};

export function PortalIntroScreen({ videoSrc, loginHref, label }: PortalIntroScreenProps) {
  const { t } = useLanguage();
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [phase, setPhase] = useState<"playing" | "leaving">("playing");
  const [useFallback, setUseFallback] = useState(false);

  const goToLogin = useCallback(() => {
    setPhase((current) => {
      if (current === "leaving") return current;
      window.setTimeout(() => router.push(loginHref), 450);
      return "leaving";
    });
  }, [loginHref, router]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || useFallback) return;

    async function playIntro() {
      video!.currentTime = 0;

      try {
        video!.muted = false;
        await video!.play();
        return;
      } catch {
        /* autoplay con sonido bloqueado — intentar en silencio */
      }

      try {
        video!.muted = true;
        await video!.play();
      } catch {
        setUseFallback(true);
      }
    }

    void playIntro();
  }, [useFallback]);

  useEffect(() => {
    if (!useFallback) return;
    const timer = window.setTimeout(goToLogin, INTRO_FALLBACK_SECONDS * 1000);
    return () => window.clearTimeout(timer);
  }, [useFallback, goToLogin]);

  return (
    <main
      className={`portal-intro fixed inset-0 z-50 flex items-center justify-center bg-black transition-opacity duration-500 ${
        phase === "leaving" ? "opacity-0" : "opacity-100"
      }`}
      aria-label={t("sweep.introAria", { label })}
    >
      {!useFallback ? (
        <video
          ref={videoRef}
          className="max-h-full max-w-full object-contain"
          src={videoSrc}
          autoPlay
          playsInline
          preload="auto"
          onEnded={goToLogin}
          onError={() => setUseFallback(true)}
        />
      ) : (
        <div className="flex flex-col items-center justify-center gap-6 px-6 text-center text-white">
          <Image
            src="/logo.jpeg"
            alt="Benjamin Franklin"
            width={120}
            height={120}
            className="rounded-full ring-4 ring-white/20 shadow-2xl"
            priority
          />
          <p className="text-lg font-semibold">{label}</p>
          <p className="text-sm text-white/60">Centro Educativo Benjamin Franklin</p>
        </div>
      )}
    </main>
  );
}
