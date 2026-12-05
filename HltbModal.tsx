import {
  ButtonItem, ModalRoot, PanelSection, PanelSectionRow, TextField,
} from "@decky/ui";
import { useState } from "react";
import { hltbLinkEntry, hltbLinkId, hltbSearch } from "./api";
import { t, useT } from "./i18n";
import { formatHours } from "./logic";
import { applyGame } from "./store";
import type { Game, HltbEntry } from "./types";

interface Props {
  game: Game;
  closeModal?: () => void;
}

const fmt = (min: number): string => (min > 0 ? formatHours(min) : "—");

/** Corrige o vínculo com o HLTB: busca por nome ou informa o ID direto. */
export default function HltbModal({ game, closeModal }: Props) {
  useT();
  const [query, setQuery] = useState(game.name);
  const [idText, setIdText] = useState(game.hltb_id ? String(game.hltb_id) : "");
  const [results, setResults] = useState<HltbEntry[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const fail = (e: unknown) => setError(t("hltb_error", { msg: String((e as any)?.message ?? e) }));
  const done = (g: Game) => {
    applyGame(g);
    closeModal?.();
  };

  return (
    <ModalRoot closeModal={closeModal} onCancel={closeModal}>
      <PanelSection title={game.name}>
        {game.hltb_name ? (
          <PanelSectionRow>
            <div className="ms-res">
              {t("hltb_linked", { name: game.hltb_name })} · {t("hltb_main")} {fmt(game.hltb_main_min ?? 0)} ·{" "}
              {t("hltb_full")} {fmt(game.hltb_full_min ?? 0)}
            </div>
          </PanelSectionRow>
        ) : null}
        <PanelSectionRow>
          <TextField label={t("hltb_query")} value={query} onChange={(e) => setQuery(e.target.value)} />
        </PanelSectionRow>
        <PanelSectionRow>
          <ButtonItem
            layout="below"
            disabled={busy || !query.trim()}
            onClick={async () => {
              setBusy(true);
              setError("");
              try {
                setResults(await hltbSearch(query.trim()));
              } catch (e) {
                fail(e);
              } finally {
                setBusy(false);
              }
            }}
          >
            {t("search")}
          </ButtonItem>
        </PanelSectionRow>
        {error ? (
          <PanelSectionRow>
            <div className="ms-res">{error}</div>
          </PanelSectionRow>
        ) : null}
        {results && results.length === 0 ? (
          <PanelSectionRow>
            <div className="ms-res">{t("hltb_no_results")}</div>
          </PanelSectionRow>
        ) : null}
        {(results ?? []).slice(0, 8).map((r) => (
          <PanelSectionRow key={r.id}>
            <ButtonItem
              layout="below"
              onClick={async () => {
                try {
                  done(await hltbLinkEntry(game.id, r));
                } catch (e) {
                  fail(e);
                }
              }}
            >
              {r.name} · {t("hltb_main")} {fmt(r.main_min)} · {t("hltb_full")} {fmt(r.full_min)}
            </ButtonItem>
          </PanelSectionRow>
        ))}
        <PanelSectionRow>
          <TextField mustBeNumeric label={t("hltb_id")} value={idText} onChange={(e) => setIdText(e.target.value)} />
        </PanelSectionRow>
        <PanelSectionRow>
          <ButtonItem
            layout="below"
            disabled={busy || !/^\d+$/.test(idText)}
            onClick={async () => {
              setBusy(true);
              setError("");
              try {
                done(await hltbLinkId(game.id, Number(idText)));
              } catch (e) {
                fail(e);
              } finally {
                setBusy(false);
              }
            }}
          >
            {t("hltb_use_id")}
          </ButtonItem>
        </PanelSectionRow>
      </PanelSection>
    </ModalRoot>
  );
}
