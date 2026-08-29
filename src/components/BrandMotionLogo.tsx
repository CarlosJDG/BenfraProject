"use client";

import Image from "next/image";
import { TAGLINE } from "@/lib/program-groups";

type BrandMotionLogoProps = {
  size?: number;
  className?: string;
};

/**
 * Escudo con giro lateral 3D (2 vueltas) y luego estático.
 * Sin sonido (pedido del cliente).
 */
export function BrandMotionLogo({ size = 176, className = "" }: BrandMotionLogoProps) {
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

      <p className="mt-4 text-xl font-extrabold tracking-[0.04em] text-slate-900 sm:text-2xl">
        BENFRAENGLISH
      </p>
      <p className="tagline mt-1.5 max-w-[20rem] text-base leading-snug sm:text-lg">{TAGLINE}</p>
    </div>
  );
}
