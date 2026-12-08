import { Focusable, ModalRoot, showModal } from "@decky/ui";
import { useRef } from "react";
import { tap } from "./eggLogic";
import { t, useLang } from "./i18n";
import { GButton, Skin } from "./ui";

/** O acordo: a ideia do pato e a versão do pinguim. */
function EggModal({ closeModal }: { closeModal?: () => void }) {
  useLang();
  return (
    <ModalRoot closeModal={closeModal} onCancel={closeModal}>
      <Skin>
        <div className="ms-egg">
          <b>{t("egg_title")}</b>
          <svg className="ms-egg-art" viewBox="0 0 900 520" role="img" aria-label={t("egg_alt")}>
          <g fill="#6b4a33"><rect x="60" y="130" width="780" height="14"/><rect x="60" y="470" width="780" height="18"/></g>
          <g fill="#38bdf8"><rect x="360" y="50" width="30" height="80"/><rect x="434" y="40" width="30" height="90" fill="#7c5cff"/><rect x="396" y="62" width="32" height="68" fill="#f2b134"/><rect x="470" y="56" width="34" height="74" fill="#34c77b"/><rect x="510" y="48" width="28" height="82" fill="#ef5d6c"/></g>
          <g>
          <path d="M200 455h-45l20 18h60zM265 455h45l-10 18h-60z" fill="#f28c28"/>
          <ellipse cx="230" cy="360" rx="105" ry="105" fill="#ffd84d"/>
          <circle cx="240" cy="225" r="78" fill="#ffd84d"/>
          <circle cx="258" cy="205" r="11" fill="#141a2e"/><circle cx="262" cy="201" r="4" fill="#fff"/>
          <path d="M300 222q70 0 74 20q-30 26-80 12z" fill="#f28c28"/>
          <path d="M180 288q55 30 112 0l-10 28-44 28-46-30z" fill="#34c77b"/>
          <path d="M285 330q90 10 150 30q10 30-20 36q-80 0-140-20z" fill="#f2c230"/>
          </g>
          <g>
          <path d="M635 455h-50l-4 18h60zM695 455h50l6 18h-62z" fill="#f28c28"/>
          <ellipse cx="665" cy="330" rx="108" ry="145" fill="#2b3350" stroke="#8e9ac4" strokeWidth="3"/>
          <ellipse cx="646" cy="365" rx="72" ry="100" fill="#f4f6ff"/>
          <circle cx="618" cy="250" r="22" fill="#fff"/><circle cx="668" cy="250" r="22" fill="#fff"/>
          <circle cx="612" cy="252" r="10" fill="#141a2e"/><circle cx="660" cy="252" r="10" fill="#141a2e"/>
          <path d="M622 276l-46 16 48 14z" fill="#f28c28"/>
          <path d="M590 322q70 28 148 0v28q-74 30-148 0z" fill="#7c5cff"/>
          <path d="M590 355q-90 0-155 5q-18 28 14 38q80 0 140-4z" fill="#3a4468"/>
          </g>
          <ellipse cx="438" cy="378" rx="36" ry="28" fill="#f7e08a" stroke="#141a2e" strokeWidth="4"/>
          <g stroke="#38bdf8" strokeWidth="6" strokeLinecap="round"><path d="M438 326v-30M400 336l-18-24M476 336l18-24"/></g>
          </svg>
          <span>{t("egg_text")}</span>
        </div>
        <GButton autoFocus onClick={() => closeModal?.()}>
          {t("win_close")}
        </GButton>
      </Skin>
    </ModalRoot>
  );
}

/** Assinatura (rodapé da página e do menu rápido): 5 toques (ou A) seguidos abrem o easter egg. */
export default function Signature({ className = "ms-sign-fixed" }: { className?: string }) {
  useLang();
  const taps = useRef({ n: 0, at: 0 });
  return (
    <Focusable
      className={`${className} ms-sign-tap`}
      onActivate={() => {
        const r = tap(taps.current, Date.now());
        taps.current = r.next;
        if (r.open) showModal(<EggModal />);
      }}
    >
      {t("sign")}
    </Focusable>
  );
}
