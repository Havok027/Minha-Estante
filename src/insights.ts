import { useEffect, useMemo, useState } from "react";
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

let candCache: Candidate[] = [];
let candKey = "";
let candPending: Promise<void> | null = null;
let candPendingKey = "";
const candSubs = new Set<(l: Candidate[]) => void>();
const gamesIds = new WeakMap<object, number>();
let gamesSeq = 0;

function gamesId(games: object): number {
  let n = gamesIds.get(games);
  if (!n) {
    n = ++gamesSeq;
    gamesIds.set(games, n);
  }
  return n;
}

/** Uma única busca por versão da biblioteca/regras: QAM, Visão geral e aba usam a mesma lista. */
function loadCandidates(key: string): void {
  if (key === candKey || (candPending && candPendingKey === key)) return;
  candPendingKey = key;
  const p: Promise<void> = getCandidates()
    .then((l) => {
      if (candPendingKey !== key) return;
      candCache = l;
      candKey = key;
      candSubs.forEach((f) => f(l));
    })
    .catch(() => undefined)
    .then(() => {
      if (candPending === p) candPending = null;
    });
  candPending = p;
}

/** Cards "Para decidir": só sugere, quem escolhe é o usuário. */
export function useCandidates(): Candidate[] {
  const games = useGames();
  const settings = useSettings();
  const [list, setList] = useState<Candidate[]>(candCache);
  useEffect(() => {
    candSubs.add(setList);
    return () => {
      candSubs.delete(setList);
    };
  }, []);
  const rules = Object.keys(settings).filter((k) => k.startsWith("rule_")).sort().map((k) => settings[k]).join(",");
  const key = `${gamesId(games)}|${settings.confirm_threshold ?? ""}|${settings.auto_off ?? ""}|${rules}`;
  useEffect(() => {
    loadCandidates(key);
  }, [key]);
  return list;
}

/** Quantos jogos aguardam decisão (fora os automáticos): o mesmo número no QAM, na Visão geral e na aba. */
export function usePendingCount(): number {
  const list = useCandidates();
  return useMemo(() => list.filter((c) => !c.auto).length, [list]);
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
