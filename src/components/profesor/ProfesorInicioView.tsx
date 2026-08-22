import Link from "next/link";
import { NavIcon } from "@/components/NavIcon";
import type { NavIconName } from "@/lib/nav";

type ResumenItem = {
  href: string;
  label: string;
  hint: string;
  icon: NavIconName;
  tone: "grupos" | "alumnos" | "informes";
  value: React.ReactNode;
};

export function ProfesorInicioView({
  grupos,
  alumnos,
  enviados,
  borradores,
}: {
  grupos: number;
  alumnos: number;
  enviados: number;
  borradores: number;
}) {
  const items: ResumenItem[] = [
    {
      href: "/profesor/grupos",
      label: "Mis grupos",
      hint: "Programa, nivel y horario",
      icon: "groups",
      tone: "grupos",
      value: (
        <span className="text-4xl font-bold tracking-tight text-[var(--primary-dark)]">{grupos}</span>
      ),
    },
    {
      href: "/profesor/alumnos",
      label: "Mis alumnos",
      hint: "Lista por grupo",
      icon: "users",
      tone: "alumnos",
      value: (
        <span className="text-4xl font-bold tracking-tight text-[var(--primary-dark)]">{alumnos}</span>
      ),
    },
    {
      href: "/profesor/informes",
      label: "Mis informes",
      hint: "Level reports",
      icon: "reports",
      tone: "informes",
      value: (
        <div className="flex flex-wrap gap-2">
          <span className="badge bg-emerald-100 text-emerald-800">{enviados} enviados</span>
          <span className="badge bg-amber-100 text-amber-800">{borradores} borradores</span>
        </div>
      ),
    },
  ];

  return (
    <div className="inicio-wrap mx-auto max-w-3xl space-y-6 pb-4">
      <div className="inicio-accent-band mx-auto w-fit max-w-full">
        <span className="inicio-accent-dot bg-[var(--primary)]" />
        <span className="inicio-accent-dot bg-[var(--gold)]" />
        <span className="inicio-accent-dot bg-[var(--accent)]" />
        <span className="px-1 text-xs font-medium text-slate-500">Tu resumen de hoy</span>
        <span className="inicio-accent-dot bg-[var(--accent)]" />
        <span className="inicio-accent-dot bg-[var(--gold)]" />
        <span className="inicio-accent-dot bg-[var(--primary)]" />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`resumen-card resumen-card--${item.tone} group flex flex-col`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className={`resumen-card-icon resumen-card-icon--${item.tone}`}>
                <NavIcon name={item.icon} className="h-5 w-5" />
              </div>
              <span className="text-lg text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-[var(--primary)]">
                →
              </span>
            </div>
            <p className="mt-4 text-xs font-bold uppercase tracking-wide text-slate-500">{item.label}</p>
            <div className="mt-2 min-h-[2.5rem]">{item.value}</div>
            <p className="mt-3 text-xs text-slate-400">{item.hint}</p>
          </Link>
        ))}
      </div>

      {borradores > 0 && (
        <Link href="/profesor/informes" className="inicio-tip block transition hover:border-amber-400/50">
          <p className="text-sm text-amber-900">
            <span className="font-semibold">Tienes {borradores} borrador{borradores !== 1 ? "es" : ""}</span>{" "}
            pendiente{borradores !== 1 ? "s" : ""} — continúa y envía cuando estés listo.
          </p>
        </Link>
      )}

      {grupos === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white/60 px-5 py-6 text-center">
          <p className="text-sm text-slate-600">
            Aún no tienes grupos asignados. El director te configurará curso, alumnos e informes.
          </p>
        </div>
      )}
    </div>
  );
}
