import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  getPublishedYearMonth,
  publishRankingPeriod,
} from "@/lib/student-ranking";

/**
 * Cierra (publica snapshot) el ranking del mes anterior en Caracas.
 * El tablero en vivo usa el mes actual; este cron fija el mes que acaba de terminar.
 * Vercel Cron: día 1 a las 04:00 UTC ≈ 00:00 America/Caracas.
 * Header: Authorization: Bearer $CRON_SECRET
 */
export async function GET(request: Request) {
  const auth = request.headers.get("authorization");
  const secret = process.env.CRON_SECRET;
  if (!secret || auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  try {
    const admin = createAdminClient();
    const yearMonth = getPublishedYearMonth(new Date());
    const ranking = await publishRankingPeriod(admin, yearMonth);
    return NextResponse.json({
      ok: true,
      yearMonth: ranking.yearMonth,
      label: ranking.label,
      count: ranking.entries.length,
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Error al publicar ranking";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
