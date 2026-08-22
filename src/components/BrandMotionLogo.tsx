"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { TAGLINE } from "@/lib/program-groups";
import { INTRO_VIDEO_SRC } from "@/lib/portal-intro";

type BrandMotionLogoProps = {
  size?: number;
  className?: string;
};

/**
 * Escudo con giro lateral 3D (2 vueltas) y luego estático.
 * Nombre + leyenda debajo.
 */
export function BrandMotionLogo({ size = 176, className = "" }: BrandMotionLogoProps) {
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    let waitingForGesture = false;

    async function start() {
      audio!.currentTime = 0;
      try {
        audio!.muted = false;
        await audio!.play();
        return;
      } catch {
        /* autoplay bloqueado */
      }
      try {
        audio!.muted = true;
        await audio!.play();
        waitingForGesture = true;
      } catch {
        /* ignore */
      }
    }

    async function unlockAudio() {
      if (!waitingForGesture || !audio) return;
      waitingForGesture = false;
      try {
        audio.muted = false;
        audio.currentTime = 0;
        await audio.play();
      } catch {
        /* ignore */
      }
    }

    void start();
    window.addEventListener("pointerdown", unlockAudio, { once: true });
    window.addEventListener("keydown", unlockAudio, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlockAudio);
      window.removeEventListener("keydown", unlockAudio);
    };
  }, []);

  return (
    <div className={`flex flex-col items-center text-center ${className}`}>
      <div style={{ width: size, height: size, perspective: `${size * 2.5}px` }}>
        <div
          className="brand-logo-flip relative shrink-0 overflow-hidden rounded-full bg-white shadow-[0_8px_28px_rgba(30,58,95,0.22)] ring-4 ring-[var(--primary)]/10"
          style={{ width: size, height: size }}
        >
          <Image
            src="/logo.jpeg"
            alt="Centro Educativo Benjamin Franklin"
            fill
            sizes={`${size}px`}
            className="object-cover object-center"
            priority
          />
        </div>
      </div>

      <audio ref={audioRef} src={INTRO_VIDEO_SRC} preload="auto" aria-hidden />

      <p className="mt-4 text-xl font-extrabold tracking-[0.04em] text-slate-900 sm:text-2xl">
        BENFRAENGLISH
      </p>
      <p className="tagline mt-1.5 max-w-[20rem] text-base leading-snug sm:text-lg">{TAGLINE}</p>
    </div>
  );
}
