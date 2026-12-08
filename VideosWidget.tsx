import { DialogButton, showModal } from "@decky/ui";
import { useEffect, useState } from "react";
import { listVideos } from "./api";
import type { VideoFile } from "./api";
import { localeTag, t, useLang } from "./i18n";
import { BTN } from "./theme";
import type { Period } from "./types";
import VideosModal from "./VideosModal";

const mb = (n: number): string => (n / 1048576).toFixed(1);

/** Widget da Visão geral: resumo dos vídeos de créditos (quantidade, espaço e os mais recentes) e acesso ao gerenciador. */
export default function VideosWidget({ size, period = "all", refDate }: { size: string; period?: Period; refDate?: { year: number; month: number } }) {
  useLang();
  const [list, setList] = useState<VideoFile[] | null>(null);
  const load = () =>
    listVideos()
      .then((l) => setList(l))
      .catch(() => setList([]));
  useEffect(() => {
    void load();
  }, []);

  const inPeriod = (ts: number): boolean => {
    if (period === "all") return true;
    const d = new Date(ts * 1000);
    const n = new Date();
    const y = refDate?.year ?? n.getFullYear();
    const m = (refDate?.month ?? n.getMonth() + 1) - 1;
    return d.getFullYear() === y && (period === "year" || d.getMonth() === m);
  };
  const made = list?.length ?? 0;
  const all = [...(list ?? [])].filter((v) => inPeriod(v.mtime)).sort((a, b) => b.mtime - a.mtime);
  const total = all.reduce((a, v) => a + v.size, 0);
  const rows = all.slice(0, size === "2x2" ? 3 : 5);

  return (
    <div className="ms-panel ms-chartp ms-vw">
      <div className="ms-vw-head">
        <div className="ms-chartp-title">{t("videos_widget")}</div>
        <span>{list ? t("videos_total", { n: all.length, mb: mb(total) }) : ""}</span>
        <div className="ms-dp-spacer" />
        <DialogButton className="ms-own ms-glow" style={BTN} onClick={() => showModal(<VideosModal onClose={() => void load()} />)}>
          {t("videos_manage")}
        </DialogButton>
      </div>
      {list && rows.length === 0 ? <div className="ms-chart-empty">{made ? t("empty_in", { p: t(`period_${period}`) }) : t("videos_none")}</div> : null}
      <div className="ms-vw-list">
        {rows.map((v) => (
          <div key={v.file} className="ms-vw-row">
            <span className="ms-vw-name">{v.name}</span>
            <span className="ms-vw-meta">
              {mb(v.size)} MB · {new Date(v.mtime * 1000).toLocaleDateString(localeTag())}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
