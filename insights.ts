import { useEffect, useState } from "react";
import { getConfirmations, getDashboard } from "./api";
import { useGames, useSettings } from "./store";
import type { Confirmation, Dashboard, Period } from "./types";

/** Números do painel; recalcula no backend quando a biblioteca ou as metas mudam. */
export function useDashboard(period: Period): Dashboard | null {
  const games = useGames();
  const settings = useSettings();
  const [data, setData] = useState<Dashboard | null>(null);
  useEffect(() => {
    let alive = true;
    getDashboard(period)
      .then((d) => alive && setData(d))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [games, settings, period]);
  return data;
}

/** Lista "Para confirmar": só sugere, quem decide é o usuário. */
export function useConfirmations(): Confirmation[] {
  const games = useGames();
  const settings = useSettings();
  const [list, setList] = useState<Confirmation[]>([]);
  useEffect(() => {
    let alive = true;
    getConfirmations()
      .then((l) => alive && setList(l))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [games, settings.confirm_threshold]);
  return list;
}
