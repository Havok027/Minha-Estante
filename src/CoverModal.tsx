import { toaster } from "@decky/api";
import { Focusable, ModalRoot, TextField } from "@decky/ui";
import { useEffect, useState } from "react";
import { sgdbFind } from "./api";
import type { CoverOption } from "./api";
import { t, useLang } from "./i18n";
import { changeCover, saveSetting, useGames, useSettings } from "./store";
import { GButton, Skin } from "./ui";

interface Props {
  gameId: number;
  closeModal?: () => void;
}

/** Escolher a capa de um jogo pelo SteamGridDB (jogos sem capa, emuladores ou capa que você prefere trocar). */
export default function CoverModal({ gameId, closeModal }: Props) {
  useLang();
  const game = useGames().find((g) => g.id === gameId);
  const settings = useSettings();
  const savedKey = settings.sgdb_key ?? "";
  const [keyText, setKeyText] = useState(savedKey);
  const [editKey, setEditKey] = useState(!savedKey);
  const [query, setQuery] = useState(game?.name ?? "");
  const [grids, setGrids] = useState<CoverOption[] | null>(null);
  const [found, setFound] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const search = async (q: string | null) => {
    setBusy(true);
    setMsg("");
    try {
      const r = await sgdbFind(gameId, q);
      setGrids(r.grids);
      setFound(r.game);
    } catch (e) {
      const m = String((e as any)?.message ?? e);
      setGrids(null);
      const key = m.includes("bad_key") ? "cover_bad_key" : m.includes("no_key") ? "cover_key_help"
        : m.includes("network") ? "cover_net" : m.includes("http_404") ? "cover_none" : null;
      setMsg(key ? t(key) : t("cover_error", { msg: m }));
      if (m.includes("bad_key") || m.includes("no_key")) setEditKey(true);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (savedKey) void search(null); // já tem chave: busca pelo appid/nome assim que abre
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!game) return null;

  const pick = async (url: string | null) => {
    await changeCover(gameId, url);
    toaster.toast({ title: t("cover_applied"), body: game.name });
    closeModal?.();
  };

  return (
    <ModalRoot closeModal={closeModal} onCancel={closeModal} {...({ bAllowFullSize: true } as any)}>
      <Skin>
        <div className="ms-cv-full">
        <div className="ms-rv-title">
          <b>{game.name}</b>
          <span>{t("cover_title")}</span>
        </div>

        {editKey ? (
          <>
            <div className="ms-modal-label">{t("cover_key")}</div>
            <div className="ms-res">{t("cover_key_help")}</div>
            <TextField value={keyText} onChange={(e: { target: { value: string } }) => setKeyText(e.target.value)} />
            <div className="ms-modal-actions">
              <GButton
                on
                disabled={!keyText.trim()}
                onClick={async () => {
                  await saveSetting("sgdb_key", keyText.trim());
                  setEditKey(false);
                  setMsg("");
                  void search(query.trim() || null);
                }}
              >
                {t("save")}
              </GButton>
              {savedKey ? <GButton onClick={() => setEditKey(false)}>{t("select_cancel")}</GButton> : null}
            </div>
          </>
        ) : (
          <>
            <div className="ms-modal-label">{t("cover_query")}</div>
            <TextField value={query} onChange={(e: { target: { value: string } }) => setQuery(e.target.value)} />
            <div className="ms-modal-actions">
              <GButton on disabled={busy || !query.trim()} onClick={() => void search(query.trim())}>
                {t("search")}
              </GButton>
              <GButton onClick={() => setEditKey(true)}>{t("cover_change_key")}</GButton>
            </div>
          </>
        )}

        {busy ? <div className="ms-res">{t("cover_loading")}</div> : null}
        {msg && !busy ? <div className="ms-res">{msg}</div> : null}
        {grids && !busy && !editKey ? (
          grids.length === 0 ? (
            <div className="ms-res">{t("cover_none")}</div>
          ) : (
            <>
              <div className="ms-modal-label">{found ? t("cover_found", { game: found }) : t("cover_pick")}</div>
              <Focusable className="ms-cv-grid" {...({ "flow-children": "grid" } as any)}>
                {grids.map((g) => (
                  <Focusable key={g.url} className="ms-thumb" onActivate={() => void pick(g.url)} onClick={() => void pick(g.url)}>
                    <img src={g.thumb} alt="" loading="lazy" decoding="async" />
                  </Focusable>
                ))}
              </Focusable>
            </>
          )
        ) : null}

        <div className="ms-modal-actions">
          {game.cover_url ? <GButton onClick={() => void pick(null)}>{t("cover_remove")}</GButton> : null}
          <GButton onClick={() => closeModal?.()}>{t("win_close")}</GButton>
        </div>
        </div>
      </Skin>
    </ModalRoot>
  );
}
