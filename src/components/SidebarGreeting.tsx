"use client";

import { GreetingDateTime } from "@/components/GreetingDateTime";
import { useLanguage } from "@/components/i18n/LanguageProvider";

export function SidebarGreeting({
  firstName,
  role,
}: {
  firstName: string;
  role: "director" | "teacher" | "student";
}) {
  const { t } = useLanguage();
  const lines =
    role === "student"
      ? [t("brand.tagline")]
      : [t("shell.thankYou"), t("shell.dedication")];

  return (
    <div className="sidebar-greeting-block">
      <p className="sidebar-greeting-title">{t("shell.hello", { name: firstName })}</p>
      <div className="mt-2 space-y-1">
        {lines.map((line) => (
          <p
            key={line}
            className={
              role === "student" ? "tagline text-center" : "sidebar-greeting-line"
            }
          >
            {line}
          </p>
        ))}
      </div>
      <GreetingDateTime compact className="sidebar-datetime-chip" />
    </div>
  );
}
