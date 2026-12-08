// Lógica pura da busca de capas (sem imports de execução: testada direto pelo Node).
export type ApiStatus = "ok" | "no_key" | "bad_key" | "not_found" | "network" | "error" | "short";

export interface Grid {
  id: number;
  url: string;
  thumb: string;
}

export interface Tile {
  key: string;
  url: string | null; // null = capa padrão da Steam
  thumb: string;
  label: string;
}

/** Capa da Steam primeiro (se houver appid), depois as do SteamGridDB. */
export function buildTiles(cdn: string | null, grids: Grid[], steamLabel: string): Tile[] {
  const out: Tile[] = cdn ? [{ key: "steam", url: null, thumb: cdn, label: steamLabel }] : [];
  for (const g of grids.slice(0, 10)) {
    out.push({ key: g.url, url: g.url, thumb: g.thumb || g.url, label: `SteamGridDB #${g.id}` });
  }
  return out;
}

/** Marcada: a escolha do usuário; senão a capa em uso; senão a primeira. */
export function selectedTile(tiles: Tile[], picked: string | null, current: string | null): Tile | null {
  return tiles.find((x) => x.key === picked) ?? tiles.find((x) => x.url === current) ?? tiles[0] ?? null;
}

export const STATUS_TEXT: Record<ApiStatus, string> = {
  ok: "api_ok",
  no_key: "cover_key_help",
  bad_key: "cover_bad_key",
  not_found: "cover_none",
  network: "cover_net",
  error: "api_error",
  short: "cover_short",
};
