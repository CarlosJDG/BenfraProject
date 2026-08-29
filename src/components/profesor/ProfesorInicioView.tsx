import {
  ActionCenter,
  ActionCenterHero,
  ActionCenterSection,
  ActionButtonLink,
  ActionTile,
  QuickStat,
  QuickStatRow,
} from "@/components/ActionCenter";

export function ProfesorInicioView({
  firstName,
  grupos,
  alumnos,
  enviados,
  borradores,
}: {
  firstName: string;
  grupos: number;
  alumnos: number;
  enviados: number;
  borradores: number;
}) {
  return (
    <ActionCenter>
      <ActionCenterHero eyebrow="Benjamin Franklin · Portal docente" title={`Hola, ${firstName}`}>
        <ActionButtonLink href="/profesor/grupos" variant="accent">
          + Crear informe de nivel
        </ActionButtonLink>
        {borradores > 0 ? (
          <ActionButtonLink href="/profesor/informes" variant="outline">
            {borradores} borrador{borradores !== 1 ? "es" : ""}
          </ActionButtonLink>
        ) : null}
      </ActionCenterHero>

      <QuickStatRow>
        <QuickStat label="Mis grupos" value={grupos} tone="primary" />
        <QuickStat label="Mis alumnos" value={alumnos} tone="gold" />
        <QuickStat label="Enviados" value={enviados} tone="success" />
        <QuickStat label="Borradores" value={borradores} tone="warning" />
      </QuickStatRow>

      <ActionCenterSection title="Clases e informes">
        <ActionTile
          featured
          href="/profesor/grupos"
          icon="reports"
          title="Crear informe de nivel"
          variant="accent"
          badge="Principal"
        />
        <ActionTile href="/profesor/grupos" icon="groups" title="Mis grupos" variant="primary" />
        <ActionTile href="/profesor/alumnos" icon="users" title="Lista de alumnos" variant="gold" />
        <ActionTile
          href="/profesor/informes"
          icon="reports"
          title="Mis informes"
          variant="navy"
          badge={borradores > 0 ? `${borradores} pendientes` : undefined}
        />
        <ActionTile href="/profesor/conversacional" icon="record" title="Conversacional" variant="neutral" />
      </ActionCenterSection>

      {borradores > 0 && (
        <div className="inicio-tip">
          <p className="text-sm text-amber-900">
            <span className="font-semibold">
              Tienes {borradores} borrador{borradores !== 1 ? "es" : ""} pendiente
              {borradores !== 1 ? "s" : ""}
            </span>
          </p>
        </div>
      )}
    </ActionCenter>
  );
}
