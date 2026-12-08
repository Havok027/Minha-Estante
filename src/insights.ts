import { useEffect, useState } from "react";
import { getCandidates, getDashboard, getRanking } from "./api";
import { useGames, useSettings } from "./store";
import type { Candidate, Dashboard, Period, RankEntry } from "./types";

/** Números do painel; recalcula no backend quando a biblioteca ou as metas mudam. */
export function useDashboard(period: Period, offset = 0): Dashboard | null {
  const games = useGames();
  const settings = useSettings();
  const [data, setData] = useState<Dashboard | null>(null);
  useEffect(() => {
    let alive = true;
    getDashboard(period, offset)
      .then((d) => alive && setData(d))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [games, settings, period, offset]);
  return data;
}

/** Cards "Para decidir": só sugere, quem escolhe é o usuário. */
export function useCandidates(): Candidate[] {
  const games = useGames();
  const settings = useSettings();
  const [list, setList] = useState<Candidate[]>([]);
  useEffect(() => {
    let alive = true;
    getCandidates()
      .then((l) => alive && setList(l))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [games, settings.confirm_threshold, settings.auto_off]);
  return list;
}

/** Ranking de conquistas dos jogos mapeados. */
export function useRanking(): RankEntry[] {
  const games = useGames();
  const [list, setList] = useState<RankEntry[]>([]);
  useEffect(() => {
    let alive = true;
    getRanking()
      .then((l) => alive && setList(l))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [games]);
  return list;
}
