"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  certificationDisplayLevel,
  levelsForProgramGroup,
} from "@/lib/advanced-levels";
import { PROGRAM_GROUPS, type ProgramGroupId } from "@/lib/program-groups";
import { BackLink, Button, Card } from "@/components/ui";

type Teacher = { id: string; full_name: string };
type Level = { level_number: number; book_name: string; units_range?: string };

export default function NuevoGrupoForm({
  teachers,
  levels,
}: {
  teachers: Teacher[];
  levels: Level[];
}) {
  const router = useRouter();
  const supabase = createClient();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [teacherId, setTeacherId] = useState(teachers[0]?.id ?? "");
  const [programGroup, setProgramGroup] = useState<ProgramGroupId>(PROGRAM_GROUPS[3].id);
  const [levelNumber, setLevelNumber] = useState(2);
  const [scheduleTime, setScheduleTime] = useState("04:30pm – 05:40pm");
  const [period, setPeriod] = useState("2026-1");

  const availableLevels = useMemo(
    () => levelsForProgramGroup(levels, programGroup),
    [levels, programGroup]
  );

  useEffect(() => {
    if (!availableLevels.length) return;
    if (!availableLevels.some((l) => l.level_number === levelNumber)) {
      setLevelNumber(availableLevels[0].level_number);
    }
  }, [availableLevels, levelNumber]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const { data, error: insertError } = await supabase
      .from("courses")
      .insert({
        teacher_id: teacherId,
        program_group: programGroup,
        level_number: levelNumber,
        schedule_time: scheduleTime,
        academic_period: period,
        is_active: true,
      })
      .select("id")
      .single();

    if (insertError || !data) {
      setError(insertError?.message ?? "No se pudo crear el grupo.");
      setLoading(false);
      return;
    }

    router.push(`/director/grupos/${data.id}`);
    router.refresh();
  }

  return (
    <Card>
      <h2 className="mb-4 text-lg font-bold text-slate-800">Crear grupo / horario</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block text-sm">
          Profesor asignado
          <select
            required
            value={teacherId}
            onChange={(e) => setTeacherId(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
          >
            {teachers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.full_name}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-sm">
          Grupo (programa)
          <select
            value={programGroup}
            onChange={(e) => setProgramGroup(e.target.value as ProgramGroupId)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
          >
            {PROGRAM_GROUPS.map((g) => (
              <option key={g.id} value={g.id}>
                {g.label}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-sm">
          Nivel
          <select
            value={levelNumber}
            onChange={(e) => setLevelNumber(Number(e.target.value))}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
          >
            {availableLevels.map((l) => (
              <option key={l.level_number} value={l.level_number}>
                Nivel {String(certificationDisplayLevel(l.level_number)).padStart(2, "0")}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-sm">
          Horario
          <input
            required
            value={scheduleTime}
            onChange={(e) => setScheduleTime(e.target.value)}
            placeholder="04:30pm – 05:40pm"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
          />
        </label>

        <label className="block text-sm">
          Periodo académico
          <input
            required
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
          />
        </label>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="flex gap-3">
          <BackLink href="/director/grupos" label="Cancelar" />
          <Button type="submit" disabled={loading || !availableLevels.length}>
            {loading ? "Creando…" : "Crear y agregar estudiantes"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
