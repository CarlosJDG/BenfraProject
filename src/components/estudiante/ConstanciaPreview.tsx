"use client";

import Image from "next/image";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { programGroupLabel } from "@/lib/program-groups";

function formatTodayLong(): string {
  return new Date().toLocaleDateString("es-VE", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function ConstanciaPreview({
  studentName,
  documentId,
  programGroup,
  levelNumber,
  scheduleTime,
}: {
  studentName: string;
  documentId: string;
  programGroup: string;
  levelNumber: number;
  scheduleTime: string;
}) {
  const { t } = useLanguage();
  const level = String(levelNumber).padStart(2, "0");
  const groupLabel = programGroupLabel(programGroup);

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[var(--shadow-sm)]">
      <div className="border-b border-slate-200 bg-slate-50 px-6 py-8 text-center">
        <div className="mx-auto mb-4 flex justify-center">
          <Image
            src="/logo.jpeg"
            alt="Benfra"
            width={72}
            height={72}
            className="rounded-full ring-2 ring-slate-200"
          />
        </div>
        <p className="text-xs font-bold uppercase tracking-wide text-slate-800">
          República Bolivariana de Venezuela
        </p>
        <p className="mt-1 text-sm font-bold text-slate-900">Centro Educativo Benjamin Franklin</p>
        <p className="mt-1 text-xs text-slate-600">RIF: J-501789495</p>
        <p className="mx-auto mt-2 max-w-md text-[11px] leading-relaxed text-slate-500">
          Urb. Concordia, Calle La Charaguara Lote 2, Edificio 4713-94359. Cabimas, Edo. Zulia.
        </p>
        <h2 className="mt-6 text-lg font-bold uppercase tracking-wide text-[var(--primary-dark)]">
          Constancia de estudio
        </h2>
      </div>

      <div className="space-y-4 px-6 py-6 text-sm leading-relaxed text-slate-700">
        <p>
          Quien suscribe, Director del Centro Educativo Benjamin Franklin, hace constar por medio de
          la presente que el(la) estudiante
        </p>
        <p className="text-center text-base font-bold uppercase text-slate-900">{studentName}</p>
        <p>
          portador(a) del documento de identidad N° <strong>{documentId}</strong>, se encuentra
          cursando estudios de idioma inglés en este plantel, en el programa{" "}
          <strong>{groupLabel}</strong>, nivel <strong>{level}</strong>, en el horario{" "}
          <strong>{scheduleTime}</strong>.
        </p>
        <p>
          Constancia que se expide a solicitud de la parte interesada, en la ciudad de Cabimas,
          Estado Zulia, a los fines consiguientes.
        </p>
        <p className="text-slate-600">{formatTodayLong()}.</p>
        <div className="pt-4 text-center">
          <p className="font-bold text-slate-900">MSC. JULIO C. DELGADO</p>
          <p className="text-xs uppercase tracking-wide text-slate-600">Director</p>
        </div>
        <p className="tagline pt-2 text-center text-sm text-[var(--accent)]">{t("brand.tagline")}</p>
        <p className="text-center text-xs text-slate-500">0414-966.91.75 · benfraenglish@gmail.com</p>
      </div>
    </div>
  );
}
