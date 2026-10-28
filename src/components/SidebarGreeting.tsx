"use client";

import { GreetingDateTime } from "@/components/GreetingDateTime";
import { TAGLINE, TEAM_GREETING_LINES } from "@/lib/program-groups";

export function SidebarGreeting({
  firstName,
  role,
}: {
  firstName: string;
  role: "director" | "teacher" | "student";
}) {
  const lines =
    role === "student" ? [TAGLINE] : [...TEAM_GREETING_LINES];

  return (
    <div className="sidebar-greeting-block">
      <p className="sidebar-greeting-title">¡Hola, {firstName}!</p>
      <div className="mt-2 space-y-1">
        {lines.map((line) => (
          <p
            key={line}
            className={
              role === "student"
                ? "tagline text-center text-[0.8125rem] leading-snug text-white/90"
                : "sidebar-greeting-line"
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
