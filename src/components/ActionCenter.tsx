import Link from "next/link";
import { NavIcon } from "@/components/NavIcon";
import type { NavIconName } from "@/lib/nav";

export type ActionTileVariant = "primary" | "accent" | "gold" | "navy" | "neutral";

export function ActionCenter({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={`action-center space-y-8 ${className}`}>{children}</div>;
}

export function ActionCenterHero({
  eyebrow,
  title,
  subtitle,
  children,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="action-center-hero">
      <div className="relative z-[1] flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          {eyebrow ? (
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/70">
              {eyebrow}
            </p>
          ) : null}
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">{title}</h1>
          {subtitle ? <p className="mt-2 max-w-xl text-sm text-white/85">{subtitle}</p> : null}
        </div>
        {children ? <div className="flex flex-wrap gap-2">{children}</div> : null}
      </div>
    </div>
  );
}

export function ActionCenterSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <div className="mb-4">
        <h2 className="action-section-title">{title}</h2>
        {description ? <p className="mt-1 text-sm text-slate-500">{description}</p> : null}
      </div>
      <div className="action-tile-grid">{children}</div>
    </section>
  );
}

export function ActionTile({
  href,
  icon,
  title,
  description,
  variant = "primary",
  badge,
  featured,
  onClick,
}: {
  href?: string;
  icon: NavIconName;
  title: string;
  description?: string;
  variant?: ActionTileVariant;
  badge?: string;
  featured?: boolean;
  onClick?: () => void;
}) {
  const className = `action-tile action-tile--${variant}${featured ? " action-tile--featured" : ""}`;

  const content = (
    <>
      <div className="action-tile-top">
        <span className={`action-tile-icon action-tile-icon--${variant}`}>
          <NavIcon name={icon} className="h-5 w-5" />
        </span>
        {badge ? <span className="action-tile-badge">{badge}</span> : null}
        <span className="action-tile-arrow" aria-hidden>
          →
        </span>
      </div>
      <p className="action-tile-title">{title}</p>
      {description ? <p className="action-tile-desc">{description}</p> : null}
    </>
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={`${className} text-left`}>
        {content}
      </button>
    );
  }

  return (
    <Link href={href ?? "#"} className={className}>
      {content}
    </Link>
  );
}

export function ActionButton({
  children,
  variant = "primary",
  className = "",
  onClick,
  disabled,
}: {
  children: React.ReactNode;
  variant?: "primary" | "accent" | "gold" | "outline";
  className?: string;
  onClick?: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`benfra-btn benfra-btn--${variant} ${className}${disabled ? " opacity-50 cursor-not-allowed" : ""}`}
    >
      {children}
    </button>
  );
}

export function ActionButtonLink({
  href,
  children,
  variant = "primary",
  className = "",
}: {
  href: string;
  children: React.ReactNode;
  variant?: "primary" | "accent" | "gold" | "outline";
  className?: string;
}) {
  return (
    <Link href={href} className={`benfra-btn benfra-btn--${variant} ${className}`}>
      {children}
    </Link>
  );
}

export function QuickStat({
  label,
  value,
  tone = "primary",
}: {
  label: string;
  value: React.ReactNode;
  tone?: "primary" | "accent" | "gold" | "success" | "warning";
}) {
  return (
    <div className={`quick-stat quick-stat--${tone}`}>
      <p className="quick-stat-label">{label}</p>
      <p className="quick-stat-value">{value}</p>
    </div>
  );
}

export function QuickStatRow({ children }: { children: React.ReactNode }) {
  return <div className="quick-stat-row">{children}</div>;
}
