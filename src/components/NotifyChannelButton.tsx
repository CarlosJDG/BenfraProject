"use client";

export function NotifyChannelButton({
  channel,
  label,
  disabled,
  loading,
  onClick,
}: {
  channel: "whatsapp" | "email";
  label?: string;
  disabled?: boolean;
  loading?: boolean;
  onClick?: () => void;
}) {
  const text = label ?? (channel === "whatsapp" ? "WhatsApp" : "Correo");
  const styles =
    channel === "whatsapp"
      ? "border-emerald-300/80 bg-emerald-50 text-emerald-900 hover:bg-emerald-100"
      : "border-sky-300/80 bg-sky-50 text-sky-900 hover:bg-sky-100";

  return (
    <button
      type="button"
      disabled={disabled || loading}
      onClick={onClick}
      className={`inline-flex min-w-[5.5rem] items-center justify-center rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${styles}`}
    >
      {loading ? "…" : text}
    </button>
  );
}

export function NotifyChannelPair({
  whatsapp,
  email,
}: {
  whatsapp: {
    disabled?: boolean;
    loading?: boolean;
    onClick?: () => void;
  };
  email: {
    disabled?: boolean;
    loading?: boolean;
    onClick?: () => void;
  };
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <NotifyChannelButton channel="whatsapp" {...whatsapp} />
      <NotifyChannelButton channel="email" {...email} />
    </div>
  );
}
