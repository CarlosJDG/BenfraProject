import { NextResponse } from "next/server";
import { friendlyDbError } from "@/lib/db-errors";
import { createClient } from "@/lib/supabase/server";
import type { ProgramGroupId } from "@/lib/program-groups";
import { PROGRAM_GROUPS } from "@/lib/program-groups";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: courseId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "director") {
    return NextResponse.json({ error: "Solo el director." }, { status: 403 });
  }

  const body = (await request.json()) as {
    teacherId?: string;
    levelNumber?: number;
    scheduleTime?: string;
    programGroup?: ProgramGroupId;
    isActive?: boolean;
  };

  const updates: Record<string, unknown> = {};

  if (body.teacherId) {
    const { data: teacher } = await supabase
      .from("profiles")
      .select("id, role, is_active")
      .eq("id", body.teacherId)
      .single();
    if (!teacher || teacher.role !== "teacher") {
      return NextResponse.json({ error: "Profesor no válido." }, { status: 400 });
    }
    updates.teacher_id = body.teacherId;
    updates.is_active = true;
  }

  if (typeof body.levelNumber === "number") {
    const { data: level } = await supabase
      .from("levels")
      .select("level_number")
      .eq("level_number", body.levelNumber)
      .single();
    if (!level) {
      return NextResponse.json({ error: "Nivel no válido." }, { status: 400 });
    }
    updates.level_number = body.levelNumber;
  }

  if (body.scheduleTime?.trim()) {
    updates.schedule_time = body.scheduleTime.trim();
  }

  if (body.programGroup) {
    const valid = PROGRAM_GROUPS.some((g) => g.id === body.programGroup);
    if (!valid) {
      return NextResponse.json({ error: "Programa no válido." }, { status: 400 });
    }
    updates.program_group = body.programGroup;
  }

  if (typeof body.isActive === "boolean") {
    updates.is_active = body.isActive;
  }

  if (!Object.keys(updates).length) {
    return NextResponse.json({ error: "Nada que actualizar." }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("courses")
    .update(updates)
    .eq("id", courseId)
    .select("*, levels(book_name, units_range)")
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: friendlyDbError(error?.message ?? "No se pudo actualizar el grupo.") },
      { status: 500 }
    );
  }

  return NextResponse.json({ course: data });
}
