import Image from "next/image";

function formatToday(): string {
  return new Date().toLocaleDateString("es-VE", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

export function StudentPortalHero({ firstName }: { firstName: string }) {
  const displayName = firstName.trim() || "Estudiante";

  return (
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1e3a5f] via-[#243b55] to-[#1a3350] px-6 py-8 text-white shadow-[var(--shadow-md)] sm:px-8">
      <div className="pointer-events-none absolute -right-8 -top-8 h-40 w-40 rounded-full bg-[var(--accent)]/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-10 left-1/3 h-32 w-32 rounded-full bg-white/5 blur-2xl" />

      <div className="relative flex flex-wrap items-start justify-between gap-6">
        <div className="min-w-0 flex-1">
          <span className="inline-block rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-white/80">
            PORTAL ESTUDIANTE
          </span>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Hello, {displayName}!
          </h1>
          <p className="mt-2 max-w-xl text-sm text-white/90 sm:text-base">
            Saber inglés te permitirá destacar del resto…
          </p>
          <span className="mt-4 inline-block rounded-full bg-white px-4 py-1.5 text-xs font-semibold capitalize text-[var(--primary-dark)] shadow-lg">
            {formatToday()}
          </span>
        </div>

        <div className="relative shrink-0">
          <div className="rounded-full bg-white/10 p-1 ring-2 ring-white/20">
            <Image
              src="/logo.jpeg"
              alt="Benjamin Franklin"
              width={88}
              height={88}
              className="rounded-full"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
