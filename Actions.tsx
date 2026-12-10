import { ConfirmModal, showModal } from "@decky/ui";
import type { ReactNode } from "react";
import { FaEraser, FaFilm, FaGlobe, FaPlus, FaSyncAlt, FaUndoAlt } from "react-icons/fa";
import AddGameModal from "./AddGameModal";
import InlineDropdown from "./dropdown";
import { getLanguagePref, t, useT } from "./i18n";
import type { LangPref } from "./i18n";
import { resetAll, saveLanguage, syncNow, useHltbProgress } from "./store";
import VideosModal from "./VideosModal";

export interface ActionItem {
  id: string;
  icon: ReactNode;
  label: string;
  run: () => void;
  /** "settings": ações de ajuste e reinício, que o menu rápido guarda na seção Ajustes. */
  group?: "settings";
}

/** Botões de ação em comum (menu rápido e painel lateral da estante), na mesma ordem. */
export function useActions(): ActionItem[] {
  useT();
  const progress = useHltbProgress();
  return [
    {
      id: "sync",
      icon: <FaSyncAlt />,
      label: progress ? `${t("sync")} · ${t("hltb_progress", { done: progress.done, total: progress.total })}` : t("sync"),
      run: () => void syncNow(),
    },
    { id: "add", icon: <FaPlus />, label: t("add_game"), run: () => showModal(<AddGameModal />) },
    { id: "videos", icon: <FaFilm />, label: t("videos_manage"), run: () => showModal(<VideosModal />) },
    {
      id: "reset",
      icon: <FaUndoAlt />,
      label: t("reset"),
      group: "settings",
      run: () =>
        showModal(
          <ConfirmModal
            strTitle={t("reset_title")}
            strDescription={t("reset_desc")}
            strOKButtonText={t("reset_ok")}
            bDestructiveWarning
            onOK={() => void resetAll(false)}
          />
        ),
    },
    {
      id: "reset_hours",
      icon: <FaEraser />,
      label: t("reset_hours"),
      group: "settings",
      run: () =>
        showModal(
          <ConfirmModal
            strTitle={t("reset_hours_title")}
            strDescription={t("reset_hours_desc")}
            strOKButtonText={t("reset_hours_ok")}
            bDestructiveWarning
            onOK={() => void resetAll(true)}
          />
        ),
    },
  ];
}

/** Seletor de idioma no estilo dos botões: "🌐 IDIOMA: Automático 🌐". */
export function LanguagePicker() {
  useT();
  const langs = [
    { data: "auto", label: t("lang_auto") },
    { data: "pt", label: "Português" },
    { data: "en", label: "English" },
    { data: "es", label: "Español" },
  ];
  return (
    <InlineDropdown
      options={langs}
      selected={getLanguagePref()}
      onChange={(l) => void saveLanguage(l as LangPref)}
      icon={<FaGlobe />}
      headPrefix={`${t("language").toUpperCase()}:`}
      center
    />
  );
}
