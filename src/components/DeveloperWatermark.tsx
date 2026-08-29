import Image from "next/image";
import developerSeal from "@/assets/developer/steppenwolf-dev-seal.png";

/** Sello discreto del desarrollador — esquina inferior derecha, sin URL pública. */
export function DeveloperWatermark() {
  return (
    <div
      className="developer-watermark pointer-events-none fixed bottom-3 right-3 z-20 select-none sm:bottom-4 sm:right-4"
      aria-hidden
    >
      <Image
        src={developerSeal}
        alt=""
        width={52}
        height={52}
        className="h-11 w-11 opacity-[0.22] sm:h-[3.25rem] sm:w-[3.25rem] sm:opacity-[0.28]"
        priority={false}
      />
      <span className="sr-only">
        Desarrollado por Carlos Delgado (SteppenWolf) — Técnico en desarrollo de aplicaciones móviles y
        analista de software
      </span>
    </div>
  );
}
