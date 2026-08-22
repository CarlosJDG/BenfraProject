import ReportForm from "@/components/ReportForm";
import { PDF_LINKS } from "@/lib/pdf-links";
import { Alert, Button } from "@/components/ui";

export default function DirectorReportEditor({ reportId }: { reportId: string }) {
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-[16rem] flex-1">
          <Alert variant="info">
            Modo administrador: edita informes, descarga PDF y sube copias escaneadas en PDF.
          </Alert>
        </div>
        <a href={PDF_LINKS.report(reportId)} download>
          <Button type="button" variant="secondary">
            Descargar informe PDF
          </Button>
        </a>
      </div>
      <ReportForm reportId={reportId} directorMode />
    </div>
  );
}
