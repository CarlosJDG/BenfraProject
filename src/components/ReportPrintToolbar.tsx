"use client";

import Link from "next/link";
import { Button } from "@/components/ui";

export function ReportPrintToolbar({
  backHref,
  reportLabel,
  blankTemplate = false,
}: {
  backHref: string;
  reportLabel: string;
  blankTemplate?: boolean;
}) {
  return (
    <div className="no-print report-print-toolbar">
      <div>
        <p className="text-sm font-semibold text-[var(--primary-dark)]">{reportLabel}</p>
        <p className="mt-1 max-w-xl text-sm text-slate-600">
          {blankTemplate ? (
            <>
              Descarga la plantilla con los alumnos del grupo. Complétala a mano, escanéala y
              súbela desde el informe en la app.
            </>
          ) : (
            <>
              Pulsa <strong>Descargar PDF</strong> y en el diálogo elige{" "}
              <strong>Guardar como PDF</strong>. Si acabas de editar, guarda los cambios antes.
            </>
          )}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link href={backHref}>
          <Button type="button" variant="secondary">
            Volver
          </Button>
        </Link>
        <Button type="button" onClick={() => window.print()}>
          Descargar PDF
        </Button>
      </div>
    </div>
  );
}
