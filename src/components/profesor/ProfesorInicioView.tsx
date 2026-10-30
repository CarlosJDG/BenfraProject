"use client";

import {
  ActionCenter,
  ActionCenterHero,
  ActionCenterSection,
  ActionButtonLink,
  ActionTile,
  QuickStat,
  QuickStatRow,
} from "@/components/ActionCenter";
import { useLanguage } from "@/components/i18n/LanguageProvider";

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
  const { t } = useLanguage();
  const draftSuffix = borradores === 1 ? "" : "s";

  return (
    <ActionCenter>
      <ActionCenterHero
        eyebrow={t("teacherHome.portalEyebrow")}
        title={t("teacherHome.hello", { name: firstName })}
      >
        <ActionButtonLink href="/profesor/grupos" variant="accent">
          {t("teacherHome.createLevelReport")}
        </ActionButtonLink>
        {borradores > 0 ? (
          <ActionButtonLink href="/profesor/informes" variant="outline">
            {t("teacherHome.draftsCount", { n: borradores, s: draftSuffix })}
          </ActionButtonLink>
        ) : null}
      </ActionCenterHero>

      <QuickStatRow>
        <QuickStat label={t("teacherHome.myGroups")} value={grupos} tone="primary" />
        <QuickStat label={t("teacherHome.myStudents")} value={alumnos} tone="gold" />
        <QuickStat label={t("teacherHome.sent")} value={enviados} tone="success" />
        <QuickStat label={t("teacherHome.drafts")} value={borradores} tone="warning" />
      </QuickStatRow>

      <ActionCenterSection title={t("teacherHome.classesReports")}>
        <ActionTile
          featured
          href="/profesor/grupos"
          icon="reports"
          title={t("teacherHome.createLevelReportTile")}
          variant="accent"
          badge={t("teacherHome.mainBadge")}
        />
        <ActionTile
          href="/profesor/grupos"
          icon="groups"
          title={t("teacherHome.myGroups")}
          variant="primary"
        />
        <ActionTile
          href="/profesor/alumnos"
          icon="users"
          title={t("teacherHome.studentList")}
          variant="gold"
        />
        <ActionTile
          href="/profesor/informes"
          icon="reports"
          title={t("teacherHome.myReports")}
          variant="navy"
          badge={
            borradores > 0
              ? t("teacherHome.pendingBadge", { n: borradores })
              : undefined
          }
        />
        <ActionTile
          href="/profesor/conversacional"
          icon="record"
          title={t("nav.conversational")}
          variant="neutral"
        />
      </ActionCenterSection>

      {borradores > 0 && (
        <div className="inicio-tip">
          <p className="text-sm text-amber-900">
            <span className="font-semibold">
              {t("teacherHome.draftsTip", {
                n: borradores,
                s: draftSuffix,
                s2: draftSuffix,
              })}
            </span>
          </p>
        </div>
      )}
    </ActionCenter>
  );
}
