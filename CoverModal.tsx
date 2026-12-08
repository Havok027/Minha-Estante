import { toaster } from "@decky/api";
import { DialogButton, Focusable, ModalRoot, Navigation, TextField, showModal } from "@decky/ui";
import { useEffect, useRef, useState } from "react";
import { LanguagePicker } from "./Actions";
import { getCover, sgdbFind } from "./api";
import type { CoverResult } from "./api";
import { STATUS_TEXT, buildTiles, selectedTile } from "./coverLogic";
import type { Tile } from "./coverLogic";
import { formatHours } from "./logic";
import { t, useLang } from "./i18n";
import { changeCover, requestTab, saveSetting, useGames, useSettings } from "./store";
import { CSS_ALL } from "./styles";
import { BTN, BTN_ON } from "./theme";
import { ROUTE } from "./types";
import { GButton, Skin } from "./ui";

function Preview({ tile, closeModal }: { tile: Tile; closeModal?: () => void }) {
  return (
    <ModalRoot closeModal={closeModal} onCancel={closeModal}>
      <Skin>
        <img className="ms-cp-big" src={tile.url ?? tile.thumb} alt="" />
        <GButton autoFocus onClick={() => closeModal?.()}>
          {t("win_close")}
        </GButton>
      </Skin>
    </ModalRoot>
  );
}

/** Página "Buscar capa" (tela cheia): capa da Steam e SteamGridDB, com cópia local ao aplicar. */
export default function CoverPage({ gameId }: { gameId: number }) {
  useLang();
  const games = useGames();
  const game = games.find((g) => g.id === gameId);
  const savedKey = useSettings().sgdb_key ?? "";
  const [query, setQuery] = useState(game?.name ?? "");
  const [searched, setSearched] = useState(game?.name ?? "");
  const [result, setResult] = useState<CoverResult | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [broken, setBroken] = useState<string[]>([]);
  const [keyText, setKeyText] = useState("");
  const [editKey, setEditKey] = useState(false);
  const [busy, setBusy] = useState(false);
  const seq = useRef(0);
  const input = useRef<HTMLDivElement>(null);

  const search = async (q: string) => {
    const mine = ++seq.current; // resposta antiga não sobrescreve a nova
    setBusy(true);
    setSearched(q);
    setPicked(null);
    setBroken([]);
    let next: CoverResult;
    try {
      next = await sgdbFind(gameId, q);
    } catch {
      next = { status: "error", game: null, grids: [], cdn: null };
    }
    if (mine !== seq.current) return;
    setResult(next);
    setBusy(false);
  };

  useEffect(() => {
    if (game) void search(game.name);
  }, [gameId, !!game]);

  if (!game) return null;

  const tiles = buildTiles(result?.cdn ?? null, result?.grids ?? [], t("cover_steam")).filter(
    (x) => !broken.includes(x.key)
  );
  const selected = selectedTile(tiles, picked, game.cover_url ?? null);
  const status = result?.status ?? null;

  const apply = async () => {
    if (!selected) return;
    setBusy(true);
    try {
      await changeCover(gameId, selected.url);
      toaster.toast({ title: t("cover_applied"), body: game.name });
      Navigation.NavigateBack();
    } catch {
      toaster.toast({ title: game.name, body: t("cover_net") });
    } finally {
      setBusy(false);
    }
  };
  const offline = async () => {
    const ok = await getCover(gameId).catch(() => null);
    toaster.toast({ title: game.name, body: t(ok ? "cover_cached" : "cover_net") });
  };
  const go = (tab: string) => {
    requestTab(tab);
    Navigation.Navigate(ROUTE);
  };
  const enlarge = () => selected && showModal(<Preview tile={selected} />);
  const row = { "flow-children": "horizontal" } as any;

  return (
    <Focusable
      className="ms-cp ms-glass-scope"
      {...({ onSecondaryButton: enlarge, onSecondaryActionDescription: t("cover_zoom") } as any)}
    >
      <style>{CSS_ALL}</style>
      <div className="ms-cp-head">
        <b>{t("app")}</b>
        <span>{t("cover_sub")}</span>
        {status ? (
          <span className={status === "ok" || status === "not_found" ? "ms-chip live" : "ms-chip"}>
            {status === "ok" || status === "not_found" ? t("api_ok") : t(STATUS_TEXT[status])}
          </span>
        ) : null}
      </div>
      <Focusable className="ms-cp-tabs" {...row}>
        <DialogButton className="ms-own" style={BTN} onClick={() => go("overview")}>
          {t("overview")}
        </DialogButton>
        <DialogButton className="ms-own" style={BTN} onClick={() => go("all")}>
          {t("tab_shelf")} ({games.filter((g) => g.status !== null && g.status !== "dropped").length})
        </DialogButton>
        <DialogButton className="ms-own" style={BTN_ON}>
          {t("cover_tab")}
        </DialogButton>
      </Focusable>
      <Focusable className="ms-cp-body" {...row}>
        <Focusable className="ms-cp-main" {...({ "flow-children": "vertical" } as any)}>
          <Focusable className="ms-cp-search" {...row}>
            <div
              ref={input}
              onKeyDown={(e: { key: string }) => {
                if (e.key === "Enter") void search(query.trim());
              }}
            >
              <TextField value={query} onChange={(e: { target: { value: string } }) => setQuery(e.target.value)} />
            </div>
            <DialogButton className="ms-own" style={BTN} onClick={() => void search(query.trim())}>
              {t("search")}
            </DialogButton>
            <DialogButton className="ms-own" style={BTN} onClick={() => setQuery("")}>
              ✕
            </DialogButton>
          </Focusable>
          <span className="ms-chip">
            {busy ? t("cover_loading") : t("cover_count", { game: result?.game ?? searched, n: tiles.length })}
          </span>
          {!busy && status && status !== "ok" ? <div className="ms-res">{t(STATUS_TEXT[status])}</div> : null}
          <Focusable className="ms-cp-grid" {...({ "flow-children": "grid" } as any)}>
            {tiles.map((x) => (
              <Focusable
                key={x.key}
                className={selected?.key === x.key ? "ms-cp-tile on" : "ms-cp-tile"}
                onActivate={() => setPicked(x.key)}
              >
                <img src={x.thumb} alt="" loading="lazy" onError={() => setBroken((b) => [...b, x.key])} />
                {selected?.key === x.key ? <i>✓</i> : null}
                <span>{x.label}</span>
              </Focusable>
            ))}
          </Focusable>
        </Focusable>
        <Focusable className="ms-cp-side" {...({ "flow-children": "vertical" } as any)}>
          <div className="ms-cp-info">
            <b>{game.name}</b>
            {game.appid !== null ? <span>AppID: {game.appid}</span> : null}
            <span>
              {game.status ? t(`st_${game.status}`) : t("not_on_shelf")} · {formatHours(game.playtime_min)}
            </span>
          </div>
          <DialogButton
            className="ms-own"
            style={BTN}
            onClick={() => {
              setKeyText(savedKey);
              setEditKey(!editKey);
            }}
          >
            SteamGridDB v2 API {savedKey && status !== "bad_key" ? "✓" : "⚠"}
          </DialogButton>
          {editKey ? (
            <>
              <span className="ms-res">{t("cover_key_help")}</span>
              <TextField
                {...({ bIsPassword: true } as any)}
                value={keyText}
                onChange={(e: { target: { value: string } }) => setKeyText(e.target.value)}
              />
              <DialogButton
                className="ms-own"
                style={BTN_ON}
                onClick={async () => {
                  await saveSetting("sgdb_key", keyText.trim());
                  setEditKey(false);
                  void search(query.trim() || game.name);
                }}
              >
                {t("save")}
              </DialogButton>
            </>
          ) : null}
          <DialogButton className="ms-own ms-cp-apply" disabled={busy || !selected} onClick={() => void apply()}>
            ✨ {t("cover_apply")}
          </DialogButton>
          <DialogButton
            className="ms-own"
            style={BTN}
            onClick={() => {
              setQuery("");
              input.current?.querySelector("input")?.focus();
            }}
          >
            ⟳ {t("cover_other")}
          </DialogButton>
          <DialogButton className="ms-own" style={BTN} onClick={() => void offline()}>
            {t("cover_offline")}
          </DialogButton>
          <LanguagePicker />
        </Focusable>
      </Focusable>
    </Focusable>
  );
}
