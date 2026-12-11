import { useMemo, useState } from "react";
import type { DreamItem } from "./dreamLogic";

const HOSTS = [
  "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps",
  "https://cdn.cloudflare.steamstatic.com/steam/apps",
  "https://cdn.akamai.steamstatic.com/steam/apps",
];

type CoverSrc = Pick<DreamItem, "appid"> & { cover?: string | null; header?: string | null };

/** Endereços em ordem de tentativa. Jogos novos só existem no caminho com hash que a Steam informa (`cover`/`header`). */
export function dreamCoverUrls(it: CoverSrc, wide: boolean): string[] {
  const portrait = [it.cover || "", ...HOSTS.map((h) => `${h}/${it.appid}/library_600x900.jpg`)];
  const header = [it.header || "", ...HOSTS.map((h) => `${h}/${it.appid}/header.jpg`)];
  return (wide ? [...header, ...portrait] : [...portrait, ...header]).filter((u, i, a) => !!u && a.indexOf(u) === i);
}

/** Capa que tenta o próximo endereço a cada erro e cai no nome do jogo se nenhum existir. */
export default function DreamCover({ it, wide = false }: { it: CoverSrc & { name: string }; wide?: boolean }) {
  const urls = useMemo(() => dreamCoverUrls(it, wide), [it.appid, it.cover, it.header, wide]);
  const [step, setStep] = useState(0);
  const src = urls[step];
  return src ? <img src={src} alt="" decoding="async" onError={() => setStep((n) => n + 1)} /> : <span className="ms-ph">{it.name}</span>;
}
