import { createAdminClient } from "@/lib/supabase/admin";
import {
  getCurrentPublishedRanking,
  getRankingHistory,
  type RankingPeriodView,
} from "@/lib/student-ranking";

export async function loadRankingForPortal(opts?: {
  includeHistory?: boolean;
}): Promise<{ ranking: RankingPeriodView; history: RankingPeriodView[] }> {
  try {
    const admin = createAdminClient();
    const ranking = await getCurrentPublishedRanking(admin);
    const history = opts?.includeHistory ? await getRankingHistory(admin) : [];
    return { ranking, history };
  } catch {
    const yearMonth = new Date().toISOString().slice(0, 7);
    return {
      ranking: {
        yearMonth,
        label: "Ranking",
        entries: [],
      },
      history: [],
    };
  }
}
