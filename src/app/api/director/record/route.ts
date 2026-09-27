import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { normalizeDocumentId, isValidDocumentId } from "@/lib/identity";
import {
  findStudentsByDocument,
  getStudentPortal,
  getStudentSubmittedReports,
} from "@/lib/student-portal";
import { ACADEMIC_TRACKS, type AcademicTrackId } from "@/lib/academic-tracks";
import { buildAcademicRecord, getHistoricalLevelScores } from "@/lib/student-academic";

async function requireDirector() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: NextResponse.json({ error: "No autorizado" }, { status: 401 }) };

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "director") {
    return { error: NextResponse.json({ error: "Solo el director." }, { status: 403 }) };
  }
  return { supabase };
}

export async function GET(request: Request) {
  const auth = await requireDirector();
  if ("error" in auth && auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const documentId = searchParams.get("documentId")?.trim() ?? "";
  const track = (searchParams.get("track") ?? "intermedio-avanzado") as AcademicTrackId;

  if (!documentId || !isValidDocumentId(documentId)) {
    return NextResponse.json({ error: "Documento inválido." }, { status: 400 });
  }
  if (!(track in ACADEMIC_TRACKS) || track === "conversacional") {
    return NextResponse.json({ error: "Trayectoria inválida." }, { status: 400 });
  }

  const admin = createAdminClient();
  const matches = await findStudentsByDocument(admin, documentId);
  if (!matches.length) {
    return NextResponse.json(
      { error: "No hay alumnos con ese documento en ningún grupo." },
      { status: 404 }
    );
  }

  const portal = await getStudentPortal(admin, documentId);
  const reports = await getStudentSubmittedReports(admin, documentId);
  const historical = await getHistoricalLevelScores(admin, documentId, track);
  const record = buildAcademicRecord(track, reports, historical);

  const levels = record.rows.map((row) => ({
    displayLevel: row.displayLevel,
    levelNumber: row.levelNumber,
    cefr: row.cefr,
    score: row.score,
    fromReport: Boolean(row.reportId && row.score != null),
  }));

  return NextResponse.json({
    fullName: matches[0].full_name,
    documentId: normalizeDocumentId(documentId),
    enrolledAvanzado: Boolean(portal?.enrolled_avanzado),
    levels,
    average: record.average,
  });
}

export async function PUT(request: Request) {
  const auth = await requireDirector();
  if ("error" in auth && auth.error) return auth.error;

  const body = (await request.json()) as {
    documentId?: string;
    track?: AcademicTrackId;
    enrolledAvanzado?: boolean;
    scores?: { displayLevel: number; score: number | null; fromReport?: boolean }[];
  };

  const documentId = body.documentId?.trim() ?? "";
  const track = (body.track ?? "intermedio-avanzado") as AcademicTrackId;

  if (!documentId || !isValidDocumentId(documentId)) {
    return NextResponse.json({ error: "Documento inválido." }, { status: 400 });
  }
  if (!(track in ACADEMIC_TRACKS) || track === "conversacional") {
    return NextResponse.json({ error: "Trayectoria inválida." }, { status: 400 });
  }

  const admin = createAdminClient();
  const normalized = normalizeDocumentId(documentId);
  const matches = await findStudentsByDocument(admin, documentId);
  if (!matches.length) {
    return NextResponse.json({ error: "Estudiante no encontrado." }, { status: 404 });
  }

  await admin.from("student_portal").upsert(
    {
      ci_normalized: normalized,
      full_name: matches[0].full_name,
      enrolled_avanzado: Boolean(body.enrolledAvanzado),
    },
    { onConflict: "ci_normalized" }
  );

  for (const row of body.scores ?? []) {
    if (row.fromReport) continue;

    const levelMeta = ACADEMIC_TRACKS[track].levels.find(
      (l) => l.displayLevel === row.displayLevel
    );
    if (!levelMeta) continue;

    if (row.score == null || Number.isNaN(row.score)) {
      await admin
        .from("student_level_scores")
        .delete()
        .eq("ci_normalized", normalized)
        .eq("track", track)
        .eq("display_level", row.displayLevel);
      continue;
    }

    const score = Math.max(0, Math.min(100, Number(row.score)));
    await admin.from("student_level_scores").upsert(
      {
        ci_normalized: normalized,
        track,
        display_level: row.displayLevel,
        level_number: levelMeta.levelNumber,
        score_percent: score,
      },
      { onConflict: "ci_normalized,track,display_level" }
    );
  }

  return NextResponse.json({ ok: true });
}
