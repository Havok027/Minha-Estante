import { DialogButton, Focusable, showModal } from "@decky/ui";
import { useMemo, useState } from "react";
import { FaBullseye, FaTag } from "react-icons/fa";
import { formatMoney, keyshopCut, topDeals } from "./dreamLogic";
import { useDream, useDreamHistory } from "./dreamStore";
import { DreamDetail, DreamPriceBlock } from "./DreamPage";
import DreamCover from "./DreamCover";
import { localeTag, t, useLang } from "./i18n";
import { requestTab } from "./store";

const money = (v: number | null, cur: string | null) => formatMoney(v, cur, localeTag());

/** Widget do Painel "Meu Sonho · Radar de Preços": melhores ofertas à esquerda; à direita, o jogo selecionado com o gráfico dele. */
export default function DreamWidget({ size }: { size: string }) {
  useLang();
  const d = useDream();
  const deals = useMemo(() => topDeals(d.items, 3), [d.items]);
  const [sel, setSel] = useState<number | null>(null);
  const cur = deals.find((x) => x.appid === sel) ?? deals[0] ?? null;
  const { points, failed } = useDreamHistory(cur?.appid ?? null);
  const wide = size.startsWith("4");
  const open = () => requestTab("dream");
  // toque/A: 1º seleciona o jogo (a direita mostra os dados dele); no já selecionado abre a janela de preços
  const pick = (appid: number) => {
    if (!wide) return open();
    if (cur?.appid === appid && sel === appid) return void showModal(<DreamDetail appid={appid} />);
    setSel(appid);
  };

  return (
    <div className={wide ? "ms-panel ms-dw wide" : "ms-panel ms-dw"}>
      <div className="ms-dw-col">
        <div className="ms-dw-head">
          <span className="ms-dw-ico"><FaBullseye /></span>
          <div>
            <b>{t("dream_widget")}</b>
            <span className="ms-dw-tag"><FaTag /> {t("dream_active")}</span>
          </div>
        </div>
        {deals.length ? (
          <Focusable className="ms-dw-list" {...({ "flow-children": "vertical" } as any)}>
            {deals.map((it) => {
              const cut = keyshopCut(it);
              return (
                <Focusable
                  key={it.appid}
                  className={cur?.appid === it.appid ? "ms-dw-row ms-on" : "ms-dw-row"}
                  onActivate={() => pick(it.appid)}
                  onClick={() => pick(it.appid)}
                  onGamepadFocus={() => wide && setSel(it.appid)}
                  onOKActionDescription={t("dream_prices")}
                >
                  <span className="ms-dw-cov"><DreamCover it={it} wide /></span>
                  <div className="ms-dw-txt">
                    <b>{it.name}</b>
                    <div className="ms-dw-prices">
                      <span>
                        <small>{t("dream_official")}</small>
                        {money(it.retail, it.currency)}
                      </span>
                      <i>vs</i>
                      <span className="key">
                        <small>{t("dream_keyshop")}</small>
                        {money(it.keyshop, it.currency)}
                      </span>
                      {cut !== null ? <em>{cut}%</em> : null}
                    </div>
                  </div>
                </Focusable>
              );
            })}
          </Focusable>
        ) : (
          <div className="ms-res ms-dw-list">{d.loaded ? t("dream_empty_short") : "…"}</div>
        )}
        <DialogButton className="ms-own ms-glow ms-dw-btn" onClick={open}>
          {t("dream_see_all", { n: d.items.length })}
        </DialogButton>
      </div>
      {wide && cur ? (
        <div className="ms-dw-col ms-dw-detail">
          <DreamPriceBlock it={cur} points={points} failed={failed} compact />
          <DialogButton className="ms-own ms-glow ms-dw-btn" onClick={open}>
            {t("dream_open_tab")} →
          </DialogButton>
        </div>
      ) : null}
    </div>
  );
}
