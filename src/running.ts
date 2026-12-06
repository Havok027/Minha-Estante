import { Router } from "@decky/ui";
import { useEffect, useState } from "react";
import { scheduleSync } from "./store";

let appId: number | null = null;
const subs = new Set<() => void>();

function setRunning(id: number | null): void {
  if (appId === id) return;
  appId = id;
  subs.forEach((f) => f());
}

function readMainRunning(): number | null {
  try {
    const id = Number((Router as any).MainRunningApp?.appid);
    return Number.isFinite(id) && id > 0 ? id : null;
  } catch {
    return null;
  }
}

/** Acompanha o jogo aberto, por evento do cliente Steam (sem polling). */
export function initRunning(): () => void {
  setRunning(readMainRunning());
  let reg: { unregister?: () => void } | undefined;
  try {
    reg = (window as any).SteamClient?.GameSessions?.RegisterForAppLifetimeNotifications?.((e: any) => {
      const id = Number(e?.unAppID);
      if (e?.bRunning) setRunning(id);
      else if (appId === id) {
        setRunning(null);
        scheduleSync(4000); // o tempo de jogo da sessão só aparece um pouco depois
      }
    });
  } catch (e) {
    console.warn("[Minha Estante] não foi possível observar o jogo em execução", e);
  }
  return () => {
    try {
      reg?.unregister?.();
    } catch {
      /* ignore */
    }
    setRunning(null);
  };
}

export function useRunningAppId(): number | null {
  const [, bump] = useState(0);
  useEffect(() => {
    setRunning(appId ?? readMainRunning());
    const f = () => bump((n) => n + 1);
    subs.add(f);
    return () => {
      subs.delete(f);
    };
  }, []);
  return appId;
}
