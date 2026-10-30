"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";

export type PanelSectionLink = {
  id: string;
  label: string;
};

export function PanelJumpNav({ sections }: { sections: PanelSectionLink[] }) {
  const [active, setActive] = useState(sections[0]?.id ?? "");

  useEffect(() => {
    const observers: IntersectionObserver[] = [];

    for (const section of sections) {
      const el = document.getElementById(section.id);
      if (!el) continue;

      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              setActive(section.id);
            }
          }
        },
        { rootMargin: "-20% 0px -65% 0px", threshold: 0 }
      );

      observer.observe(el);
      observers.push(observer);
    }

    return () => observers.forEach((o) => o.disconnect());
  }, [sections]);

  function scrollTo(id: string) {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      setActive(id);
    }
  }

  return (
    <nav className="panel-jump-nav" aria-label="Secciones del panel">
      {sections.map((section) => (
        <button
          key={section.id}
          type="button"
          onClick={() => scrollTo(section.id)}
          className={`panel-jump-link${active === section.id ? " panel-jump-link--active" : ""}`}
        >
          {section.label}
        </button>
      ))}
    </nav>
  );
}

export function ProfilePanel({
  children,
  role,
}: {
  children: React.ReactNode;
  role: "director" | "teacher" | "student";
}) {
  const { t } = useLanguage();
  const roleLabel =
    role === "director"
      ? t("sweep.roleDirector")
      : role === "teacher"
        ? t("sweep.roleTeacherPortal")
        : t("sweep.roleStudentPortal");

  return (
    <div className="profile-panel">
      <div className="profile-panel-strip">
        <span className="profile-panel-dot profile-panel-dot--primary" />
        <span className="profile-panel-dot profile-panel-dot--gold" />
        <span className="profile-panel-dot profile-panel-dot--accent" />
        <p className="profile-panel-strip-label">{roleLabel}</p>
        <span className="profile-panel-dot profile-panel-dot--accent" />
        <span className="profile-panel-dot profile-panel-dot--gold" />
        <span className="profile-panel-dot profile-panel-dot--primary" />
      </div>
      <div className="profile-panel-body">{children}</div>
    </div>
  );
}

export function PanelSection({
  id,
  title,
  description,
  children,
  accent = "primary",
}: {
  id: string;
  title: string;
  description?: string;
  children: React.ReactNode;
  accent?: "primary" | "accent" | "gold" | "navy";
}) {
  return (
    <section id={id} className={`panel-section panel-section--${accent}`}>
      <div className="panel-section-head">
        <h2 className="panel-section-title">{title}</h2>
        {description ? <p className="panel-section-desc">{description}</p> : null}
      </div>
      <div className="panel-section-content">{children}</div>
    </section>
  );
}
