"use client";

import Link from "next/link";
import { NavIcon } from "@/components/NavIcon";
import type { NavIconName } from "@/lib/nav";

export type ModalActionVariant = "primary" | "accent" | "gold" | "navy" | "neutral" | "outline";

export function ModalActionButton({
  icon,
  title,
  description,
  variant = "primary",
  href,
  onClick,
  disabled,
  external,
}: {
  icon: NavIconName;
  title: string;
  description?: string;
  variant?: ModalActionVariant;
  href?: string;
  onClick?: () => void;
  disabled?: boolean;
  external?: boolean;
}) {
  const inner = (
    <>
      <span className={`modal-action-icon modal-action-icon--${variant}`}>
        <NavIcon name={icon} className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1 text-left">
        <span className="block text-sm font-bold text-[var(--primary-dark)]">{title}</span>
        {description ? (
          <span className="mt-0.5 block text-xs leading-snug text-slate-500">{description}</span>
        ) : null}
      </span>
      <span className="modal-action-arrow" aria-hidden>
        →
      </span>
    </>
  );

  const className = `modal-action-btn modal-action-btn--${variant}${disabled ? " modal-action-btn--disabled" : ""}`;

  if (href && !disabled) {
    if (external || href.startsWith("/api/") || href.endsWith(".pdf")) {
      return (
        <a href={href} className={className} target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined} download={href.includes("/pdf") ? true : undefined}>
          {inner}
        </a>
      );
    }
    return (
      <Link href={href} className={className} onClick={onClick}>
        {inner}
      </Link>
    );
  }

  return (
    <button type="button" className={className} onClick={onClick} disabled={disabled}>
      {inner}
    </button>
  );
}

export function ModalActionGrid({ children }: { children: React.ReactNode }) {
  return <div className="modal-action-grid">{children}</div>;
}

export function ModalInfoBox({
  children,
  tone = "info",
}: {
  children: React.ReactNode;
  tone?: "info" | "success" | "warning";
}) {
  return <div className={`modal-info-box modal-info-box--${tone}`}>{children}</div>;
}
