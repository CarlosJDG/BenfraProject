import { createAdminClient } from "@/lib/supabase/admin";
import {
  getCurrentPublishedRanking,
  getInstitutionMedalOfHonor,
  getRankingHistory,
  type RankingPeriodView,
} from "@/lib/student-ranking";

export async function loadRankingForPortal(opts?: {
  includeHistory?: boolean;
  /** Director: lista completa institucional (sin filtro 90% / Top 10). */
  institutionWide?: boolean;
}): Promise<{
  ranking: RankingPeriodView;
  history: RankingPeriodView[];
  institutionRanking: RankingPeriodView | null;
}> {
  try {
    const admin = createAdminClient();
    const [ranking, history, institutionRanking] = await Promise.all([
      getCurrentPublishedRanking(admin),
      opts?.includeHistory ? getRankingHistory(admin) : Promise.resolve([]),
      opts?.institutionWide ? getInstitutionMedalOfHonor(admin) : Promise.resolve(null),
    ]);
    return {
      ranking: opts?.institutionWide && institutionRanking ? institutionRanking : ranking,
      history,
      institutionRanking,
    };
  } catch {
    const yearMonth = new Date().toISOString().slice(0, 7);
    const empty: RankingPeriodView = {
      yearMonth,
      label: "Medal of Honor",
      entries: [],
    };
    return {
      ranking: empty,
      history: [],
      institutionRanking: opts?.institutionWide ? empty : null,
    };
  }
}
