import { DialogButton, Focusable } from "@decky/ui";
import { useMemo, useState } from "react";
import { FaBullseye, FaTag } from "react-icons/fa";
import { formatMoney, keyshopCut, topDeals } from "./dreamLogic";
import { useDream, useDreamHistory } from "./dreamStore";
import { DreamPriceBlock } from "./DreamPage";
import { coverUrls } from "./cover";
import { localeTag, t, useLang } from "./i18n";
import { requestTab } from "./store";
import { GButton } from "./ui";

const money = (v: number | null, cur: string | null) => formatMoney(v, cur, localeTag());

/** Widget do Painel "Meu Sonho · Radar de Preços": melhores ofertas e o gráfico do jogo escolhido. */
export default function DreamWidget({ size }: { size: string }) {
  useLang();
  const d = useDream();
  const deals = useMemo(() => topDeals(d.items, size.endsWith("x3") ? 4 : 3), [d.items, size]);
  const [sel, setSel] = useState<number | null>(null);
  const cur = deals.find((x) => x.appid === sel) ?? deals[0] ?? null;
  const { points, failed } = useDreamHistory(cur?.appid ?? null);
  const wide = size.startsWith("4");
  const open = () => requestTab("dream");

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
              const src = coverUrls({ id: -it.appid, appid: it.appid, cover_url: null })[1];
              return (
                <DialogButton
                  key={it.appid}
                  className={cur?.appid === it.appid ? "ms-own ms-dw-row ms-on" : "ms-own ms-dw-row"}
                  onClick={() => (wide ? setSel(it.appid) : open())}
                  onGamepadFocus={() => wide && setSel(it.appid)}
                >
                  <img src={src} alt="" loading="lazy" />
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
                        {cut !== null ? <em>{cut}%</em> : null}
                      </span>
                    </div>
                  </div>
                </DialogButton>
              );
            })}
          </Focusable>
        ) : (
          <div className="ms-res">{d.loaded ? t("dream_empty_short") : "…"}</div>
        )}
        <GButton onClick={open}>{t("dream_see_all", { n: d.items.length })}</GButton>
      </div>
      {wide && cur ? (
        <div className="ms-dw-col">
          <DreamPriceBlock it={cur} points={points} failed={failed} compact />
          <GButton tone="primary" onClick={open}>
            {t("dream_open_tab")} →
          </GButton>
        </div>
      ) : null}
    </div>
  );
}
