"use client";

import { useEffect, useState } from "react";

const VENEZUELA_TZ = "America/Caracas";

function formatVenezuelaDateTime() {
  const now = new Date();
  const date = now.toLocaleDateString("es-VE", {
    timeZone: VENEZUELA_TZ,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const time = now.toLocaleTimeString("es-VE", {
    timeZone: VENEZUELA_TZ,
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
  return { date, time };
}

function pickCityFromAddress(address: Record<string, string> | undefined) {
  if (!address) return null;
  return (
    address.city ||
    address.town ||
    address.municipality ||
    address.village ||
    address.county ||
    address.state_district ||
    null
  );
}

async function resolveCityFromCoords(lat: number, lon: number): Promise<string | null> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&accept-language=es`,
      { headers: { Accept: "application/json" } }
    );
    if (!res.ok) return null;
    const data = await res.json();
    return pickCityFromAddress(data.address);
  } catch {
    return null;
  }
}

async function resolveCityFromIp(): Promise<string | null> {
  try {
    const res = await fetch("https://ipapi.co/json/");
    if (!res.ok) return null;
    const data = await res.json();
    return data.city ?? data.region ?? null;
  } catch {
    return null;
  }
}

async function detectCity(): Promise<string | null> {
  if (typeof navigator !== "undefined" && navigator.geolocation) {
    const fromGps = await new Promise<string | null>((resolve) => {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const city = await resolveCityFromCoords(pos.coords.latitude, pos.coords.longitude);
          resolve(city);
        },
        () => resolve(null),
        { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 }
      );
    });
    if (fromGps) return fromGps;
  }
  return resolveCityFromIp();
}

/** Fecha/hora Venezuela + ciudad al iniciar sesión */
export function GreetingDateTime({
  compact = false,
  className = "",
}: {
  compact?: boolean;
  className?: string;
}) {
  const [label, setLabel] = useState<string | null>(null);
  const [datePart, setDatePart] = useState<string | null>(null);
  const [timePart, setTimePart] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const { date, time } = formatVenezuelaDateTime();
      let city: string | null = null;
      try {
        city = await detectCity();
      } catch {
        city = null;
      }
      if (cancelled) return;

      const parts = [`${date} · ${time}`];
      if (city) parts.push(city);
      setLabel(parts.join(" · "));
      setDatePart(date);
      setTimePart(city ? `${time} · ${city}` : time);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (compact) {
    return (
      <div className={className}>
        <p className="font-medium leading-snug">
          {datePart ?? "Cargando…"}
        </p>
        {timePart ? (
          <p className="mt-0.5 text-[0.7rem] leading-snug text-white/75">{timePart}</p>
        ) : null}
      </div>
    );
  }

  return (
    <p
      className={`inline-flex max-w-full flex-wrap justify-center rounded-full bg-white/10 px-4 py-1.5 text-center text-xs normal-case leading-relaxed text-white/85 backdrop-blur-sm ${className}`.trim()}
    >
      {label ?? "Cargando fecha y ubicación…"}
    </p>
  );
}
