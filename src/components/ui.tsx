import Link from "next/link";

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border)] pb-5">
      <div>
        <h1 className="page-title">{title}</h1>
        {description && <p className="page-desc">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function Button({
  children,
  variant = "primary",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "danger" | "accent" | "gold" | "outline";
}) {
  const base =
    "inline-flex items-center justify-center rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-200 disabled:opacity-50 active:scale-[0.98]";
  const styles = {
    primary:
      "bg-gradient-to-br from-[var(--primary)] to-[var(--primary-light)] text-white shadow-[0_4px_14px_rgb(30_58_95_/_0.28)] hover:shadow-[0_6px_20px_rgb(30_58_95_/_0.34)]",
    secondary:
      "border border-[var(--border)] bg-white text-slate-700 shadow-sm hover:bg-slate-50",
    danger:
      "bg-gradient-to-br from-[var(--accent)] to-[#e0304a] text-white shadow-[0_4px_14px_rgb(200_16_46_/_0.28)] hover:opacity-95",
    accent:
      "bg-gradient-to-br from-[var(--accent)] to-[#e0304a] text-white shadow-[0_4px_14px_rgb(200_16_46_/_0.28)] hover:shadow-[0_6px_20px_rgb(200_16_46_/_0.34)]",
    gold:
      "bg-gradient-to-br from-[var(--gold)] to-[#e8c56a] text-[var(--primary-dark)] shadow-[0_4px_14px_rgb(212_168_67_/_0.3)]",
    outline:
      "border-2 border-[var(--primary)]/25 bg-white text-[var(--primary)] hover:bg-[var(--primary)]/5",
  };
  return (
    <button className={`${base} ${styles[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
}

export function ButtonLink({
  href,
  children,
  variant = "primary",
  className = "",
}: {
  href: string;
  children: React.ReactNode;
  variant?: "primary" | "secondary" | "danger" | "accent" | "gold" | "outline";
  className?: string;
}) {
  const base =
    "inline-flex items-center justify-center rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-200 active:scale-[0.98]";
  const styles = {
    primary:
      "bg-gradient-to-br from-[var(--primary)] to-[var(--primary-light)] text-white shadow-[0_4px_14px_rgb(30_58_95_/_0.28)] hover:shadow-[0_6px_20px_rgb(30_58_95_/_0.34)]",
    secondary:
      "border border-[var(--border)] bg-white text-slate-700 shadow-sm hover:bg-slate-50",
    danger:
      "bg-gradient-to-br from-[var(--accent)] to-[#e0304a] text-white shadow-[0_4px_14px_rgb(200_16_46_/_0.28)]",
    accent:
      "bg-gradient-to-br from-[var(--accent)] to-[#e0304a] text-white shadow-[0_4px_14px_rgb(200_16_46_/_0.28)] hover:shadow-[0_6px_20px_rgb(200_16_46_/_0.34)]",
    gold:
      "bg-gradient-to-br from-[var(--gold)] to-[#e8c56a] text-[var(--primary-dark)] shadow-[0_4px_14px_rgb(212_168_67_/_0.3)]",
    outline:
      "border-2 border-[var(--primary)]/25 bg-white text-[var(--primary)] hover:bg-[var(--primary)]/5",
  };
  return (
    <Link href={href} className={`${base} ${styles[variant]} ${className}`}>
      {children}
    </Link>
  );
}

export function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-2xl border border-[var(--border)] bg-white p-5 shadow-[var(--shadow-sm)] transition-shadow duration-200 hover:shadow-[var(--shadow-md)] ${className}`}
    >
      {children}
    </div>
  );
}

export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1 text-sm font-medium text-[var(--primary)] transition hover:text-[var(--primary-light)]"
    >
      ← {label}
    </Link>
  );
}

export function Alert({
  variant,
  children,
}: {
  variant: "error" | "success" | "info";
  children: React.ReactNode;
}) {
  const styles = {
    error: "bg-red-50 text-red-700 border-red-100",
    success: "bg-emerald-50 text-emerald-800 border-emerald-100",
    info: "bg-amber-50 text-amber-800 border-amber-100",
  };
  return (
    <p className={`rounded-xl border px-4 py-3 text-sm ${styles[variant]}`}>{children}</p>
  );
}

/** @deprecated Usar AppShell — se mantiene por compatibilidad temporal */
export function AppHeader({ subtitle }: { subtitle?: string }) {
  return null;
}
