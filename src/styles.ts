export const CSS = `
.ms-scroll { height: calc(100vh - 190px); overflow-y: auto; padding: 4px 16px 36px; box-sizing: border-box; }
.ms-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 6px 10px 6px; }
.ms-toolbar .ms-count { margin-right: auto; opacity: .75; font-size: 14px; }
.ms-drag-hint { padding: 0 12px 10px; opacity: .6; font-size: 13px; }
.ms-grid { --rowh: 262px; display: flex; flex-wrap: wrap; align-content: flex-start; justify-content: flex-start;
  background: linear-gradient(to bottom, transparent calc(var(--rowh) - 16px), #a2733e calc(var(--rowh) - 16px),
  #7d522a calc(var(--rowh) - 8px), #4b2f17 100%) 0 0 / 100% var(--rowh) repeat-y; touch-action: pan-y; }
.ms-cell { position: relative; flex: none; width: 170px; height: var(--rowh); box-sizing: border-box;
  content-visibility: auto; contain-intrinsic-size: 170px 262px; user-select: none; }
.ms-cell.ms-spine-cell { width: 76px; contain-intrinsic-size: 76px 262px; }
.ms-cell.ms-drop .ms-card, .ms-cell.ms-drop .ms-spine { outline: 3px dashed #ffd24a; }
.ms-cell.ms-dragging { z-index: 20; pointer-events: none; }
.ms-cell.ms-dragging .ms-card, .ms-cell.ms-dragging .ms-spine { box-shadow: 0 14px 24px rgba(0,0,0,.65); opacity: .95; }
.ms-card, .ms-spine { position: absolute; bottom: 16px; border-radius: 8px 8px 4px 4px;
  box-shadow: 0 6px 10px rgba(0,0,0,.5); outline: 3px solid transparent; transition: transform 120ms ease; }
.ms-card { left: 10px; width: 150px; height: 232px; }
.ms-card.gpfocus, .ms-card:focus, .ms-spine.gpfocus, .ms-spine:focus { transform: translateY(-8px) scale(1.04);
  outline-color: #fff; z-index: 2; }
.ms-rib { height: 22px; line-height: 22px; padding: 0 8px; font-size: 11px; font-weight: 800; letter-spacing: .6px;
  color: #fff; text-transform: uppercase; border-radius: 8px 8px 0 0; white-space: nowrap; overflow: hidden;
  text-overflow: ellipsis; box-sizing: border-box; }
.ms-cover { position: absolute; top: 22px; left: 0; right: 0; bottom: 0; overflow: hidden; border-radius: 0 0 4px 4px;
  background: #14181f; }
.ms-cover img { width: 100%; height: 100%; object-fit: cover; display: block; }
.ms-ph { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
  padding: 14px 10px 44px; text-align: center; font-weight: 700; font-size: 15px; word-break: break-word; }
.ms-status { position: absolute; top: 6px; right: 6px; padding: 1px 6px; border-radius: 3px; font-size: 10px;
  font-weight: 700; text-transform: uppercase; max-width: 100px; white-space: nowrap; overflow: hidden;
  text-overflow: ellipsis; box-shadow: 0 1px 4px rgba(0,0,0,.5); }
.ms-livebadge { position: absolute; top: 5px; left: 6px; font-size: 14px; padding: 0 4px; border-radius: 4px; background: rgba(20,184,166,.9); }
.ms-info { position: absolute; left: 6px; right: 6px; bottom: 6px; padding: 4px 8px; border-radius: 10px;
  background: rgba(18,18,22,.88); font-size: 12px; font-weight: 600; white-space: nowrap; overflow: hidden;
  text-overflow: ellipsis; }
.ms-spine { left: 7px; width: 62px; height: 232px; display: flex; flex-direction: column; overflow: hidden;
  background: var(--sp-bg); color: var(--sp-fg); }
.ms-spine .ms-rib { text-align: center; padding: 0; flex: none; }
.ms-spine-t { flex: 1; min-height: 0; display: flex; justify-content: center; padding: 8px 0; }
.ms-spine-t span { writing-mode: vertical-rl; transform: rotate(180deg); height: 100%; max-height: 100%;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 17px; font-weight: 600; }
.ms-spine-bar { flex: none; height: 6px; }
.ms-empty { padding: 40px; text-align: center; opacity: .7; }
.ms-stats { display: flex; width: 100%; gap: 6px; flex-wrap: wrap; }
.ms-stat { flex: 1 1 28%; min-width: 70px; background: rgba(255,255,255,.07); border-radius: 4px;
  padding: 6px 8px; text-align: center; }
.ms-stat b { display: block; font-size: 18px; }
.ms-stat span { font-size: 11px; opacity: .75; }
.ms-now { width: 100%; font-size: 13px; }
.ms-now b { display: block; font-size: 15px; }
.ms-rv { width: 100%; box-sizing: border-box; padding: 4px 6px; }
.ms-rv-head { position: sticky; top: 0; z-index: 4; display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 8px 4px 10px; background: rgba(14,16,30,.92); backdrop-filter: blur(12px); }
.ms-rv-title { display: flex; flex-direction: column; min-width: 0; }
.ms-rv-title b { font-size: 18px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ms-rv-title span { font-size: 12px; opacity: .7; }
.ms-rv-list { max-height: calc(100vh - 170px); overflow-y: auto; padding: 4px 4px 24px; }
.ms-rv-sec { margin: 0 0 14px; padding: 10px 12px; border-radius: 18px; border: 1px solid rgba(255,255,255,.18);
  background: linear-gradient(135deg, rgba(255,255,255,.1), rgba(255,255,255,.03)); }
.ms-rv-sec.done { border-color: rgba(190,170,255,.55); }
.ms-rv-sh { font-size: 15px; font-weight: 700; margin: 8px 0 8px; }
.ms-rv-sh small { font-weight: 400; opacity: .6; }
.ms-opts { display: flex; flex-direction: column; gap: 6px; }
.ms-opts .DialogButton { display: flex; align-items: center; }
.ms-fgroup { margin: 0 0 10px; }
.ms-fgroup .ms-opts { margin: 8px 0 4px 14px; }
.ms-chips { display: flex; flex-wrap: wrap; gap: 8px; }
.ms-win-panel { display: flex; flex-direction: column; gap: 10px; margin-top: 12px; padding: 12px; border-radius: 18px;
  border: 1px solid rgba(255,255,255,.22); background: linear-gradient(135deg, rgba(255,255,255,.12), rgba(255,255,255,.03));
  backdrop-filter: blur(14px) saturate(140%); box-sizing: border-box; }
.ms-sign { text-align: center; opacity: .35; font-size: 11px; letter-spacing: 1px; padding: 14px 0 4px; }
.ms-sign-fixed { position: fixed; left: 0; right: 0; bottom: 6px; text-align: center; opacity: .3; font-size: 11px;
  letter-spacing: 1px; pointer-events: none; z-index: 1; }
@media (prefers-reduced-motion: reduce) { .ms-card, .ms-spine { transition: none; } }
`;

export const CSS_DASH = `
.ms-dash { display: flex; flex-direction: column; gap: 10px; width: 100%; max-width: 100%; box-sizing: border-box;
  overflow: hidden; }
.ms-dash * { box-sizing: border-box; min-width: 0; }
.ms-panel { background: linear-gradient(135deg, rgba(255,255,255,.15), rgba(255,255,255,.04)); backdrop-filter: blur(14px) saturate(140%); border: 1px solid rgba(255,255,255,.22); border-radius: 16px; padding: 14px; }
.ms-periods { display: flex; gap: 6px; }
.ms-goal { display: flex; align-items: center; gap: 14px; }
.ms-goal h3 { margin: 0 0 4px; font-size: 18px; }
.ms-goal p { margin: 0 0 8px; opacity: .65; font-size: 13px; }
.ms-ring { position: relative; flex: none; }
.ms-ring-c { position: absolute; inset: 0; display: flex; flex-direction: column;
  align-items: center; justify-content: center; }
.ms-ring-c b { font-size: 30px; line-height: 1; }
.ms-ring-c span { font-size: 12px; opacity: .65; }
.ms-two { display: flex; gap: 10px; }
.ms-two .ms-panel { flex: 1; min-width: 0; }
.ms-mini small { display: block; opacity: .65; font-size: 12px; }
.ms-mini b { font-size: 20px; }
.ms-now { display: flex; align-items: center; gap: 12px; }
.ms-now .ms-ico { font-size: 28px; }
.ms-now small { display: block; opacity: .65; font-size: 12px; }
.ms-tiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; }
.ms-dash.compact .ms-tiles { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.ms-tile { background: linear-gradient(135deg, rgba(255,255,255,.15), rgba(255,255,255,.04)); backdrop-filter: blur(14px) saturate(140%); border: 1px solid rgba(255,255,255,.22); border-radius: 14px; padding: 10px 12px;
  display: flex; justify-content: space-between; align-items: center; outline: 3px solid transparent;
  transition: transform 120ms ease; }
.ms-tile.gpfocus, .ms-tile:focus { transform: scale(1.02); outline-color: #fff; }
.ms-dash.compact .ms-tile.gpfocus, .ms-dash.compact .ms-tile:focus { transform: none; }
.ms-tile > div { flex: 1; min-width: 0; }
.ms-tile small { display: flex; align-items: center; gap: 6px; opacity: .8; font-size: 12px; white-space: nowrap;
  overflow: hidden; text-overflow: ellipsis; }
.ms-tile small i { width: 8px; height: 8px; border-radius: 50%; display: inline-block; }
.ms-tile b { display: block; font-size: 24px; }
.ms-tile .ms-ico { font-size: 22px; }
.ms-dash.compact .ms-goal h3 { font-size: 15px; }
.ms-dash.compact .ms-panel { padding: 10px; border-radius: 12px; }
.ms-dash.compact .ms-tile { padding: 8px 10px; }
.ms-dash.compact .ms-tile b { font-size: 18px; }
.ms-dash.compact .ms-tile .ms-ico { font-size: 18px; }
.ms-dash.compact .ms-tile small { font-size: 11px; }
.ms-dash.compact .ms-mini b { font-size: 16px; }
.ms-dash.compact .ms-goal { gap: 10px; }
.ms-dash.compact .ms-goal p { font-size: 12px; }
.ms-dash .ms-goal > div:last-child { flex: 1; min-width: 0; }
.ms-dash .ms-mini b, .ms-dash .ms-now b { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: block; }
.ms-dash.wide { max-width: 980px; }
.ms-btnrow { display: flex; gap: 6px; width: 100%; }
.ms-btnrow.wrap { flex-wrap: wrap; }
.ms-detail { background: linear-gradient(135deg, rgba(255,255,255,.15), rgba(255,255,255,.04)); backdrop-filter: blur(14px) saturate(140%); border: 1px solid rgba(255,255,255,.22); border-radius: 14px; padding: 10px;
  width: 100%; box-sizing: border-box; display: flex; flex-direction: column; gap: 8px; }
.ms-detail-head { display: flex; gap: 10px; }
.ms-detail-head img { width: 72px; height: 108px; object-fit: cover; border-radius: 6px; flex: none; }
.ms-detail-info { display: flex; flex-direction: column; gap: 2px; min-width: 0; font-size: 12px; }
.ms-detail-info b { font-size: 15px; }
.ms-detail-info span { opacity: .75; }
.ms-bar { height: 6px; background: rgba(255,255,255,.22); border-radius: 3px; overflow: hidden; }
.ms-bar i { display: block; height: 100%; width: 100%; background: #4b6bff;
  transform-origin: left center; }
.ms-crow { display: flex; align-items: center; gap: 12px; padding: 10px 14px; margin: 0 6px 8px;
  background: linear-gradient(135deg, rgba(255,255,255,.15), rgba(255,255,255,.04)); backdrop-filter: blur(14px) saturate(140%); border: 1px solid rgba(255,255,255,.22); border-radius: 12px; }
.ms-crow .ms-ctext { flex: 1; min-width: 0; }
.ms-crow .ms-ctext b { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ms-crow .ms-ctext span { opacity: .7; font-size: 13px; }
.ms-hint { padding: 6px 14px 12px; opacity: .7; font-size: 13px; }
.ms-res { opacity: .6; font-size: 12px; }
`;

export const CSS_CARDS = `
.ms-dcard { display: flex; gap: 12px; margin: 0 6px 10px; padding: 10px; background: linear-gradient(135deg, rgba(255,255,255,.15), rgba(255,255,255,.04)); backdrop-filter: blur(14px) saturate(140%);
  border: 1px solid rgba(255,255,255,.22); border-radius: 14px; outline: 3px solid transparent; }
.ms-dcard.gpfocuswithin { outline-color: rgba(255,255,255,.35); }
.ms-dcover { width: 84px; height: 126px; object-fit: cover; border-radius: 6px; flex: none; }
.ms-dbody { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
.ms-dname { font-size: 16px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ms-dreason { font-size: 12px; opacity: .72; }
.ms-dbody .ms-btnrow { margin-top: auto; padding-top: 6px; }
.ms-rrow { display: flex; align-items: center; gap: 12px; margin: 0 6px 8px; padding: 10px 14px;
  background: linear-gradient(135deg, rgba(255,255,255,.15), rgba(255,255,255,.04)); backdrop-filter: blur(14px) saturate(140%); border: 1px solid rgba(255,255,255,.22); border-radius: 12px; outline: 3px solid transparent;
  content-visibility: auto; contain-intrinsic-size: auto 56px; }
.ms-rrow.gpfocus, .ms-rrow:focus { outline-color: #fff; }
.ms-rpos { width: 28px; text-align: center; font-weight: 700; opacity: .7; }
.ms-rmain { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
.ms-rmain b { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 14px; }
.ms-rtext { font-size: 12px; opacity: .8; white-space: nowrap; }
`;

export const CSS_SEL = `
.ms-selbar { position: sticky; top: 0; z-index: 5; display: flex; flex-direction: column; gap: 8px;
  margin: 0 6px 10px; padding: 10px 12px; border-radius: 18px; background: linear-gradient(135deg, rgba(60,64,110,.88), rgba(24,26,52,.92));
  border: 1px solid rgba(130,140,255,.3); box-shadow: 0 6px 16px rgba(0,0,0,.4); }
.ms-selbar .ms-seltxt { font-size: 13px; opacity: .8; }
.ms-dcard.sel { border-color: #ffd24a; box-shadow: 0 0 16px rgba(255,210,74,.35); }
.ms-check { position: absolute; top: 8px; right: 10px; width: 24px; height: 24px; border-radius: 50%; background: #ffd24a;
  color: #1b1d27; font-weight: 800; display: flex; align-items: center; justify-content: center; }
.ms-dcard { position: relative; }
.ms-dsug { font-size: 12px; color: #ffd24a; }
`;

export const CSS_WIN = `
.ms-gamepage { box-sizing: border-box; padding: 0 16px; }
.ms-win { --tint: #3b82f6; position: relative; height: calc(100vh - 100px); width: auto; max-width: none; box-sizing: border-box; padding: 16px 28px 28px; border-radius: 18px; overflow-x: hidden; overflow-y: auto;
  min-height: 0; background: linear-gradient(160deg, var(--tint-a, #2a3550) 0%, #14161d 72%);
  border: 1px solid rgba(255,255,255,.12); }
.ms-win-head { display: flex; gap: 16px; align-items: flex-start; }
.ms-win-cover { position: relative; flex: none; width: 124px; height: 192px; border-radius: 8px 8px 4px 4px;
  box-shadow: 0 8px 18px rgba(0,0,0,.55); background: #14181f; }
.ms-win-info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; animation: ms-fade 380ms ease both; }
.ms-win-plat { font-size: 12px; font-weight: 800; letter-spacing: 1px; opacity: .75; text-transform: uppercase; }
.ms-win-name { font-size: 22px; font-weight: 700; line-height: 1.15; }
.ms-win-sub { font-size: 14px; opacity: .8; }
.ms-win-line { font-size: 13px; opacity: .8; }
.ms-win-body { display: flex; flex-direction: column; gap: 10px; margin-top: 12px; }
.ms-win-row { display: flex; gap: 8px; align-items: center; }
.ms-disc { display: inline-block; width: 18px; height: 18px; border-radius: 50%; background: #d4dbe8; position: relative;
  vertical-align: middle; margin-right: 8px; animation: ms-spin 1.1s linear infinite; }
.ms-disc::before, .ms-bigdisc::before { content: ""; position: absolute; left: 50%; top: 50%; width: 6px; height: 6px; margin: -3px 0 0 -3px;
  border-radius: 50%; background: #14161d; }
.ms-disc::after { content: ""; position: absolute; left: 50%; top: 2px; width: 2px; height: 5px; margin-left: -1px; background: #7c5cff; }
.ms-intro { position: absolute; inset: 0; z-index: 30; display: flex; align-items: center; justify-content: center;
  background: #0c0a08; animation: ms-introout 380ms ease 2050ms both; }
.ms-stage { position: relative; width: 124px; height: 192px; animation: ms-grow 520ms cubic-bezier(.2,.8,.2,1) both; }
.ms-shelfline { position: absolute; left: -90px; right: -90px; bottom: -10px; height: 10px; border-radius: 3px;
  background: linear-gradient(#7d522a, #4b2f17); opacity: .9; }
.ms-case { position: absolute; inset: 0; border-radius: 6px; background: #1b1d4a; box-shadow: 0 8px 18px rgba(0,0,0,.6); }
.ms-case-t { position: absolute; left: 0; right: 0; bottom: 14px; text-align: center; font-size: 13px; padding: 0 6px;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis; opacity: .92; }
.ms-bigdisc { position: absolute; right: -34px; top: 18px; width: 92px; height: 92px; border-radius: 50%; background: #d4dbe8;
  animation: ms-spin 1.3s linear 1050ms infinite; }
.ms-bigdisc i { position: absolute; left: 50%; top: 6px; width: 4px; height: 16px; margin-left: -2px; border-radius: 2px; background: #7c5cff; }
.ms-front { position: absolute; inset: 0; transform-origin: left center; border-radius: 8px 8px 4px 4px; background: #14181f;
  overflow: hidden; animation: ms-swing 640ms cubic-bezier(.5,0,.2,1) 560ms both; backface-visibility: hidden; }
.ms-front .ms-cover { top: 22px; }
@keyframes ms-grow { 0% { opacity: .2; transform: translate(var(--dx, 0), var(--dy, 0)) scale(.38); } 100% { opacity: 1; transform: none; } }
@keyframes ms-swing { 0% { transform: perspective(900px) rotateY(0); } 100% { transform: perspective(900px) rotateY(-112deg); } }
@keyframes ms-introout { 0% { opacity: 1; } 100% { opacity: 0; visibility: hidden; } }
@keyframes ms-fade { 0% { opacity: 0; transform: translateY(8px); } 100% { opacity: 1; transform: none; } }
@keyframes ms-spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .ms-intro { display: none; } .ms-win-info { animation: none; } .ms-disc { animation: none; } }
`;

/** Vidro fosco nos controles nativos do Steam (abas, botões de linha, menus suspensos). Melhor esforço: as classes são do cliente. */
export const CSS_GLASS = `
.ms-glass-scope .DialogButton:not(.ms-own), .ms-glass-scope .DialogDropDown {
  border-radius: 16px !important; border: 1px solid rgba(255,255,255,.28) !important;
  background: linear-gradient(135deg, rgba(255,255,255,.18), rgba(255,255,255,.05)) !important;
  backdrop-filter: blur(14px) saturate(140%); box-shadow: 0 2px 6px rgba(0,0,0,.35) !important; }
.ms-glass-scope .DialogButton:not(.ms-own).gpfocus, .ms-glass-scope .DialogButton:not(.ms-own):focus, .ms-glass-scope .DialogDropDown.gpfocus {
  background: linear-gradient(135deg, rgba(255,255,255,.34), rgba(255,255,255,.12)) !important; border-color: #fff !important; }
.ms-glass-scope [class*="gamepaddialog_Field_"] { background: transparent !important; box-shadow: none !important; }
.ms-glass-scope [class*="gamepaddialog_FieldChildren"] { background: transparent !important; }
.ms-page [class*="gamepadtabbedpage_Tab_"] { border-radius: 999px !important; padding: 6px 18px !important; margin: 0 4px !important;
  border: 1px solid rgba(255,255,255,.22); background: linear-gradient(135deg, rgba(255,255,255,.14), rgba(255,255,255,.04)) !important;
  backdrop-filter: blur(14px) saturate(140%); box-shadow: inset 0 1px 0 rgba(255,255,255,.3); }
.ms-page [class*="gamepadtabbedpage_Tab_"][class*="Active"] { background: linear-gradient(135deg, rgba(255,255,255,.28), rgba(255,255,255,.10)) !important;
  border-color: rgba(255,255,255,.5); box-shadow: none; }
`;


/** Foco no estilo "Geração de quadros" do Panel de Control: borda azul luminosa, fundo escuro e lista embutida. Transições curtas. */
export const CSS_FOCUS = `
/* repouso: limpo e discreto */
.ms-dash .ms-tile, .ms-dash .ms-panel { background: rgba(20,22,46,.55); backdrop-filter: none;
  border: 1px solid rgba(255,255,255,.12); box-shadow: none; }
.ms-tile, .ms-dcard, .ms-own, .ms-idd-head, .ms-idd-item, .ms-glass-scope .DialogButton, .ms-glass-scope .DialogDropDown {
  transition: box-shadow 140ms ease, border-color 140ms ease, background-color 140ms ease; }
.ms-card, .ms-spine { transition: transform 140ms ease, box-shadow 140ms ease, outline-color 140ms ease; }

/* foco / D-pad: borda azul grossa com brilho difuso e realce interno */
.ms-tile.gpfocus, .ms-tile:focus-visible, .ms-dcard.gpfocus, .ms-dcard:focus-visible,
.ms-card.gpfocus, .ms-card:focus-visible, .ms-spine.gpfocus, .ms-spine:focus-visible,
.ms-own.gpfocus, .ms-own:focus-visible, .ms-idd-head.gpfocus, .ms-idd-item.gpfocus,
.ms-glass-scope .DialogButton.gpfocus, .ms-glass-scope .DialogDropDown.gpfocus {
  border-color: #4b6bff !important; outline: none !important;
  box-shadow: 0 0 0 2px #4b6bff, 0 0 10px 1px rgba(75,107,255,.35), inset 0 0 0 1px rgba(255,255,255,.12) !important; }
.ms-tile.gpfocus, .ms-tile:focus-visible, .ms-dcard.gpfocus, .ms-dcard:focus-visible,
.ms-idd-head.gpfocus, .ms-idd-item.gpfocus { background-color: #22252d !important; }
.ms-dash.compact .ms-tile.gpfocus { transform: none; }

/* lista embutida (como "Geração de quadros"): cabeçalho com seta, itens com ✓ à esquerda */
.ms-idd { display: flex; flex-direction: column; gap: 6px; width: 100%; }
.ms-idd-label { font-size: 12px; font-weight: 700; letter-spacing: .6px; text-transform: uppercase; opacity: .85; padding: 4px 6px 0; }
.ms-idd-head { display: flex; align-items: center; justify-content: space-between; padding: 12px 16px; border-radius: 18px;
  border: 1px solid rgba(255,255,255,.16); background: rgba(255,255,255,.04); font-weight: 700; font-size: 15px; }
.ms-idd-chev { font-size: 16px; opacity: .85; }
.ms-idd-list { display: flex; flex-direction: column; padding: 4px 0; }
.ms-idd-item { position: relative; display: flex; align-items: center; gap: 10px; padding: 11px 14px; margin: 0 2px;
  border: 1px solid transparent; border-radius: 18px; font-size: 15px; }
.ms-idd-item + .ms-idd-item::before { content: ""; position: absolute; top: -1px; left: 18px; right: 18px; height: 1px;
  background: rgba(255,255,255,.1); }
.ms-idd-item.gpfocus::before, .ms-idd-item.gpfocus + .ms-idd-item::before { opacity: 0; }
.ms-idd-ck { width: 1.4em; text-align: center; font-weight: 700; }

/* menus suspensos nativos (janela do jogo etc.) */
[class*="contextmenu_contextMenuContainer"], [class*="contextmenu_contextMenu_"] {
  border: 1px solid rgba(255,255,255,.16) !important; border-radius: 18px !important; overflow: hidden;
  background: rgba(18,20,26,.97) !important; }
[class*="contextmenu_"] .gpfocus { background: #22252d !important; border-radius: 16px;
  box-shadow: 0 0 0 2px #4b6bff, 0 0 10px 1px rgba(75,107,255,.35) !important; transition: box-shadow 140ms ease; }
@media (prefers-reduced-motion: reduce) { .ms-tile, .ms-dcard, .ms-card, .ms-spine, .ms-idd-head, .ms-idd-item { transition: none; } }
`;

/**
 * Pegada gamer (dark, alto contraste): superfícies escuras com profundidade, bordas definidas, foco azul-violeta luminoso
 * e o MESMO tamanho/alinhamento de botão em todas as telas. Vem depois de CSS_FOCUS e vence por especificidade/!important.
 */
export const CSS_GAMER = `
.ms-glass-scope, .ms-page, .ms-win, .ms-modal, .ms-rv { --ms-h: 44px; --ms-r: 14px; --ms-line: rgba(255,255,255,.12);
  --ms-s1: #1b1d24; --ms-s2: #13151a; --ms-acc: #4b6bff; --ms-foc: #4b6bff; }

/* superfícies */
.ms-dash .ms-panel, .ms-dash .ms-tile, .ms-detail, .ms-dcard, .ms-crow, .ms-rrow, .ms-rv-sec, .ms-win-panel {
  background: linear-gradient(180deg, var(--ms-s1), var(--ms-s2)) !important; backdrop-filter: none !important;
  border: 1px solid var(--ms-line) !important; border-radius: 14px; box-shadow: 0 6px 16px rgba(0,0,0,.38), inset 0 1px 0 rgba(255,255,255,.05); }
.ms-win { background: linear-gradient(160deg, var(--tint-a, #2a3550) 0%, #0c0e1c 70%) !important; border: 1px solid var(--ms-line) !important;
  box-shadow: 0 10px 30px rgba(0,0,0,.55); }
.ms-selbar { background: linear-gradient(180deg, #23262e, #16181d) !important; border: 1px solid var(--ms-line) !important; }
.ms-goal h3, .ms-rv-title b, .ms-win-name { letter-spacing: .3px; }
.ms-res, .ms-hint, .ms-seltxt { opacity: .78; }
.ms-now[class*="ms-link"], .ms-link { cursor: pointer; }

/* botões: mesma altura, centralizados, sem quebra (resolve o "Live service" torto) */
.ms-win-row, .ms-btnrow { display: grid !important; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 8px; width: 100%; align-items: stretch; }
.ms-btnrow.wrap { flex-wrap: nowrap; }
.ms-btnrow.g2 { grid-auto-flow: row; grid-template-columns: repeat(2, minmax(0, 1fr)); }
.ms-btnrow.g3 { grid-auto-flow: row; grid-template-columns: repeat(3, minmax(0, 1fr)); }
.ms-win-row.post { grid-auto-flow: row; grid-template-columns: minmax(0, 1fr) 72px; }
.ms-win-row .ms-own, .ms-btnrow .ms-own, .ms-modal-actions .ms-own, .ms-qam .ms-own, .ms-toolbar .ms-own, .ms-modal .ms-own:not(.ms-opt) {
  height: var(--ms-h) !important; min-height: var(--ms-h) !important; padding: 0 10px !important; margin: 0 !important;
  box-sizing: border-box !important; display: flex !important; align-items: center !important; justify-content: center !important;
  gap: 6px; line-height: 1.1 !important; white-space: nowrap; overflow: hidden; width: auto !important; min-width: 0 !important;
  border-radius: var(--ms-r) !important; flex: none !important; }
.ms-win-row.actions .ms-own { font-size: 13px !important; }
.ms-dcard, .ms-selbar { --ms-h: 38px; }
.ms-dcard .ms-btnrow .ms-own, .ms-selbar .ms-btnrow .ms-own { font-size: 12px !important; padding: 0 6px !important; }
.ms-detail { --ms-h: 40px; }
.ms-detail .ms-btnrow .ms-own { font-size: 12px !important; padding: 0 4px !important; }
.ms-toolbar { --ms-h: 40px; }
.ms-toolbar .ms-own { padding: 0 16px !important; }
.ms-opts .ms-own { min-height: var(--ms-h); height: auto; }
.ms-modal .ms-own.ms-opt { min-height: var(--ms-h); height: auto; padding: 8px 14px; white-space: normal; justify-content: flex-start; text-align: left; border-radius: var(--ms-r); }
.ms-ico-live { font-size: 16px; line-height: 1; display: inline-block; }
.ms-win-row .ms-own.ms-locked { opacity: .55; }
.ms-win-hint { font-size: 12px; padding: 0 6px; opacity: .85; }
.ms-win-hint.ready { color: #4ade80; opacity: 1; }
.ms-modal { width: 100%; box-sizing: border-box; padding: 4px 6px; display: flex; flex-direction: column; gap: 10px; }
.ms-modal-actions { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 8px; margin-top: 6px; }
.ms-modal-label { font-size: 12px; font-weight: 700; letter-spacing: .6px; text-transform: uppercase; opacity: .85; padding: 2px 6px 0; }
.ms-helptext p { margin: 0 0 10px; font-size: 14px; line-height: 1.45; opacity: .92; }

/* QAM */
.ms-qam .ms-own { margin: 6px 0 !important; width: 100% !important; }

/* ajuda (?) ao lado do rótulo */
.ms-idd-labelrow { display: flex; align-items: center; gap: 8px; padding: 4px 6px 0; }
.ms-idd-labelrow .ms-idd-label { padding: 0; }
.ms-help { flex: none; width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center;
  font-weight: 800; font-size: 14px; color: #fff; border: 1px solid rgba(255,255,255,.35); background: rgba(255,255,255,.1);
  transition: box-shadow 140ms ease, border-color 140ms ease; }

.ms-toolbar { --ms-h: 40px; align-items: center; }
.ms-gauge { display: flex; align-items: center; gap: 10px; margin-right: auto; }
.ms-gauge svg { width: 58px; height: 58px; flex: none; filter: drop-shadow(0 0 6px rgba(75,107,255,.35)); }
.ms-gauge-txt { display: flex; flex-direction: column; line-height: 1.25; }
.ms-gauge-txt b { font-size: 14px; }
.ms-gauge-txt span { font-size: 12px; opacity: .7; }
.ms-seg { display: flex; gap: 4px; padding: 3px; border-radius: 16px; border: 1px solid var(--ms-line); background: rgba(0,0,0,.25); }
.ms-toolbar .ms-seg .ms-own, .ms-toolbar .ms-own { gap: 8px; }
.ms-toolbar .ms-seg .ms-own { padding: 0 12px !important; height: 34px !important; min-height: 34px !important; }
.ms-toolbar .ms-own svg, .ms-vact .ms-own svg { font-size: 13px; opacity: .85; flex: none; }
.ms-vact { display: flex; gap: 8px; width: auto; }
.ms-vact .ms-own { width: 96px !important; font-size: 13px !important; }
.ms-pv { display: flex; justify-content: center; }
.ms-pv video { max-height: 56vh; max-width: 100%; border-radius: 12px; background: #000; }

.ms-split { display: flex; gap: 16px; height: calc(100vh - 190px); padding: 4px 16px 0; box-sizing: border-box; }
.ms-main { flex: 1; min-width: 0; overflow-y: auto; padding-bottom: 36px; }
.ms-side { width: 300px; flex: none; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; padding: 0 4px 36px 16px;
  border-left: 1px solid var(--ms-line); box-sizing: border-box; }
.ms-filterbar { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) 48px; gap: 8px; align-items: start; padding: 4px 2px 8px; }
.ms-filterbar .ms-own { height: 44px !important; min-height: 44px !important; padding: 0 !important; width: 100% !important; justify-content: center; }
.ms-searchrow { padding: 0 2px 8px; }
.ms-gauge-big { align-self: center; width: 190px; height: 190px; filter: drop-shadow(0 0 10px rgba(59,108,255,.35)); }
.ms-gauge-big svg { width: 100%; height: 100%; }
.ms-side-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.ms-side-row b { font-size: 14px; }
.ms-side-cap { font-size: 12px; opacity: .75; margin-top: -4px; }
.ms-side .ms-seg .ms-own { width: 44px !important; padding: 0 !important; height: 34px !important; min-height: 34px !important; }
.ms-topic { display: flex; align-items: center; gap: 8px; font-size: 12px; font-weight: 800; letter-spacing: 1.2px; text-transform: uppercase; opacity: .85; padding: 6px 4px 2px; }
.ms-topic::after { content: ""; flex: 1; height: 1px; background: var(--ms-line); }

/* botões no estilo do mockup: fundo escuro, borda em degradê azul→violeta, ícone + texto centralizados */
.ms-glow { background: linear-gradient(#171a33, #171a33) padding-box, linear-gradient(90deg, #4b6bff, #b45cff) border-box !important;
  border: 2px solid transparent !important; border-radius: 14px !important; color: #fff !important; box-shadow: 0 0 10px rgba(110,100,255,.22) !important; }
.ms-glow.ms-on { background: linear-gradient(135deg, #2f3f98, #5f3aa8) padding-box, linear-gradient(90deg, #7f9bff, #d08cff) border-box !important; }
.ms-qam .ms-idd-head, .ms-side .ms-idd-head, .ms-filterbar .ms-idd-head {
  background: linear-gradient(#171a33, #171a33) padding-box, linear-gradient(90deg, #4b6bff, #b45cff) border-box !important;
  border: 2px solid transparent !important; border-radius: 14px !important; min-height: 44px; box-sizing: border-box; padding: 0 14px !important;
  box-shadow: 0 0 10px rgba(110,100,255,.22) !important; }
.ms-idd-val { display: flex; align-items: center; gap: 8px; min-width: 0; font-weight: 600; }
.ms-idd-val svg { font-size: 14px; opacity: .85; flex: none; }
.ms-idd-head.center { justify-content: center; position: relative; }
.ms-idd-head.center .ms-idd-chev { position: absolute; right: 12px; }
.ms-glow.gpfocus, .ms-glow:focus-visible, .ms-qam .ms-idd-head.gpfocus, .ms-side .ms-idd-head.gpfocus, .ms-filterbar .ms-idd-head.gpfocus {
  border-color: transparent !important; box-shadow: 0 0 0 2px rgba(255,255,255,.85), 0 0 14px 2px rgba(120,110,255,.55) !important; }

/* gerenciador de vídeos */
.ms-vlist { display: flex; flex-direction: column; gap: 8px; max-height: 52vh; overflow-y: auto; padding: 2px 4px; }
.ms-vrow { display: flex; align-items: center; gap: 12px; padding: 8px 10px; border-radius: 14px; border: 1px solid var(--ms-line);
  background: linear-gradient(180deg, var(--ms-s1), var(--ms-s2)); }
.ms-vthumb { flex: none; width: 54px; height: 96px; border-radius: 8px; overflow: hidden; background: #0c0e12; display: flex; align-items: center; justify-content: center; font-size: 24px; }
.ms-vthumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
.ms-vinfo { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.ms-vinfo b { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ms-vinfo span { font-size: 12px; opacity: .7; }

/* capas (SteamGridDB) */
.ms-cv-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(104px, 1fr)); gap: 10px; max-height: 46vh; overflow-y: auto; padding: 6px 4px; }
.ms-thumb { aspect-ratio: 2 / 3; border-radius: 10px; overflow: hidden; border: 1px solid var(--ms-line); background: #0c0e1c; transition: box-shadow 140ms ease, border-color 140ms ease; }
.ms-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }

/* foco luminoso também nos itens novos e nas abas */
.ms-help.gpfocus, .ms-help:focus-visible, .ms-thumb.gpfocus, .ms-thumb:focus-visible, .ms-link.gpfocus, .ms-link:focus-visible,
.ms-detail-head.gpfocus, .ms-detail-head:focus-visible,
.ms-page [class*="gamepadtabbedpage_Tab_"].gpfocus {
  border-color: var(--ms-foc) !important; outline: none !important;
  box-shadow: 0 0 0 2px var(--ms-foc), 0 0 10px 1px rgba(75,107,255,.35), inset 0 0 0 1px rgba(255,255,255,.12) !important; }
.ms-link.gpfocus, .ms-detail-head.gpfocus { border-radius: 14px; }
@media (prefers-reduced-motion: reduce) { .ms-help, .ms-thumb { transition: none; } }

/* v0.8.7: botões do menu rápido mais finos (o espaço entre eles continua o mesmo) */
.ms-glass-scope.ms-qam { --ms-h: 34px; }
.ms-qam .ms-own { margin: 6px 0 !important; }
.ms-qam .ms-idd-head { min-height: 34px; padding: 0 12px !important; }
.ms-qam .ms-idd-item { padding: 8px 12px; }

/* card "Meu próximo jogo" */
.ms-next { display: flex; flex-direction: column; gap: 8px; }
.ms-next-head { display: flex; align-items: center; gap: 10px; }
.ms-next-head .ms-ico { font-size: 26px; }
.ms-next-head b { display: block; font-size: 15px; }
.ms-next-head small { display: block; opacity: .7; font-size: 12px; }
.ms-next-view { position: relative; overflow: hidden; height: 108px; border-radius: 12px; background: rgba(0,0,0,.35); border: 1px solid var(--ms-line); }
.ms-next-strip { position: absolute; left: 0; top: 6px; display: flex; gap: 8px; will-change: transform; }
.ms-next-it { flex: none; width: 64px; height: 96px; border-radius: 8px; overflow: hidden; background: #22252f; display: flex; align-items: center; justify-content: center;
  text-align: center; font-size: 10px; font-weight: 700; padding: 4px; box-sizing: border-box; opacity: .85; }
.ms-next-it img { width: 100%; height: 100%; object-fit: cover; display: block; }
.ms-next-it.win { opacity: 1; outline: 2px solid #b45cff; box-shadow: 0 0 14px 2px rgba(150,110,255,.7); }
.ms-next-mark { position: absolute; left: 50%; top: 0; bottom: 0; width: 2px; margin-left: -1px; background: rgba(255,255,255,.55); pointer-events: none; }
.ms-next-name { text-align: center; font-weight: 700; font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ms-next-btns { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.ms-next-btns .ms-own { height: 36px !important; min-height: 36px !important; padding: 0 10px !important; margin: 0 !important; width: auto !important; min-width: 0 !important;
  display: flex !important; align-items: center !important; justify-content: center !important; white-space: nowrap; gap: 6px; font-size: 13px !important; }
.ms-next-btns.one { grid-template-columns: minmax(0, 1fr); }
@media (prefers-reduced-motion: reduce) { .ms-next-strip { transition: none !important; } }

/* editar meta: − valor + */
.ms-stepper { display: grid; grid-template-columns: 72px minmax(0, 1fr) 72px; gap: 10px; align-items: center; }
.ms-stepper .ms-own { height: 52px !important; min-height: 52px !important; font-size: 26px !important; padding: 0 !important; width: auto !important; }
.ms-stepper-val { text-align: center; font-size: 40px; font-weight: 800; line-height: 1; }
.ms-stepper.ms-compact { grid-template-columns: 56px minmax(0, 1fr) 56px; gap: 8px; }
.ms-stepper.ms-compact .ms-own { height: 40px !important; min-height: 40px !important; font-size: 18px !important; }
.ms-stepper.ms-compact .ms-stepper-val { font-size: 22px; }
.ms-stepper-val small { display: block; font-size: 12px; font-weight: 600; opacity: .65; margin-top: 4px; }

/* v0.9.4: página do jogo compacta, para caber inteira na tela do portátil (sem rolar) */
.ms-win.ms-glass-scope { --ms-h: 38px; padding: 12px 22px 12px !important; }
.ms-win .ms-win-cover { width: 96px; height: 148px; }
.ms-win .ms-win-head { gap: 14px; }
.ms-win .ms-win-info { gap: 2px; }
.ms-win .ms-win-name { font-size: 20px; }
.ms-win .ms-win-sub { font-size: 13px; }
.ms-win .ms-win-line { font-size: 12px; }
.ms-win .ms-win-panel { gap: 6px; margin-top: 8px; padding: 8px; }
.ms-win .ms-btnrow .ms-own, .ms-win .ms-win-row .ms-own { font-size: 13px !important; }
.ms-win .ms-idd-label { padding-top: 0; }
.ms-win .ms-idd-head { min-height: 38px; padding: 0 14px; }
.ms-win .ms-win-hint { font-size: 11px; line-height: 1.2; }

/* v0.9.7: botões e menus do menu rápido com a mesma altura, largura e espaçamento */
.ms-qam .ms-own.ms-glow, .ms-qam .ms-idd-head { height: var(--ms-h) !important; min-height: var(--ms-h) !important; box-sizing: border-box !important;
  border-radius: 14px !important; font-size: 14px !important; }
.ms-qam .ms-idd-head { margin: 6px 0 !important; width: 100% !important; }
.ms-qam .ms-idd { gap: 0; margin: 0; }
.ms-qam .ms-idd-labelrow { margin-top: 2px; }
.ms-qam .ms-idd-list { margin-top: 6px; }
.ms-qam .ms-idd-item { min-height: 32px; }

/* Visão geral nova (dashboard) */
.ms-toprow { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
.ms-grid2 { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: 10px; align-items: start; }
.ms-col { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
.ms-chartp-title { font-size: 12px; font-weight: 800; letter-spacing: 1.2px; text-transform: uppercase; opacity: .8; margin-bottom: 6px; }
.ms-chart-stats { display: flex; gap: 18px; margin-bottom: 4px; }
.ms-chart:not(.compact) { display: flex; flex-direction: row; align-items: stretch; gap: 18px; }
.ms-chart:not(.compact) .ms-chart-stats { flex: 0 0 auto; flex-direction: column; justify-content: center; gap: 12px; margin: 0; min-width: 150px; }
.ms-chart-plot { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.ms-chart-legend { display: flex; flex-direction: column; gap: 6px; margin-top: 4px; font-size: 11px; opacity: .8; }
.ms-chart-legend span { display: flex; align-items: center; gap: 8px; }
.ms-chart-legend i { display: inline-block; flex: 0 0 auto; }
.ms-chart-legend i.bar { width: 10px; height: 12px; border-radius: 3px; background: linear-gradient(#b45cff, #4b6bff); }
.ms-chart-legend i.line { width: 16px; height: 3px; border-radius: 2px; }
.ms-chart-stats small { display: block; font-size: 11px; opacity: .6; text-transform: uppercase; letter-spacing: .8px; }
.ms-chart-stats b { font-size: 20px; white-space: nowrap; }
.ms-chart-stats b i { font-style: normal; font-size: 12px; font-weight: 600; opacity: .6; margin-left: 3px; }
.ms-chart svg { display: block; width: 100%; height: auto; }
.ms-chart-empty { font-size: 12px; opacity: .6; margin: 2px 0 4px; }
.ms-chart.compact .ms-chart-empty { font-size: 11px; }
.ms-dash.compact .ms-chartp { padding: 10px; }
.ms-top-list { display: flex; flex-direction: column; gap: 4px; }
.ms-top-row { display: grid; grid-template-columns: minmax(0, 4fr) minmax(0, 5fr) auto; align-items: center; gap: 10px; padding: 6px 8px; border-radius: 10px;
  border: 1px solid transparent; font-size: 13px; }
.ms-top-name { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-weight: 600; }
.ms-top-bar { height: 8px; border-radius: 6px; background: rgba(255,255,255,.08); overflow: hidden; display: block; }
.ms-top-bar i { display: block; height: 100%; border-radius: 6px; background: linear-gradient(90deg, #4b6bff, #b45cff); box-shadow: 0 0 8px rgba(120,110,255,.5); }
.ms-top-h { font-weight: 700; font-size: 12px; opacity: .85; white-space: nowrap; }
.ms-top-row.gpfocus, .ms-top-row:focus-visible, .ms-gs-item.gpfocus, .ms-gs-item:focus-visible {
  border-color: #4b6bff !important; box-shadow: 0 0 0 2px #4b6bff, 0 0 10px 1px rgba(75,107,255,.35) !important; background: #22252d; outline: none !important; }

.ms-gs-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-bottom: 8px; }
.ms-gs-head b { font-size: 12px; font-weight: 800; letter-spacing: 1.2px; text-transform: uppercase; opacity: .8; }
.ms-gs-tabs { display: flex; gap: 8px; }
.ms-gs-tabs .ms-own { height: 32px !important; min-height: 32px !important; padding: 0 12px !important; margin: 0 !important; width: auto !important; font-size: 13px !important;
  display: flex !important; align-items: center !important; white-space: nowrap; }
.ms-gs-row { display: flex; gap: 10px; overflow-x: auto; padding: 6px 4px 8px; }
.ms-gs-item { flex: none; width: 92px; display: flex; flex-direction: column; gap: 3px; padding: 5px; border-radius: 10px; border: 1px solid transparent; }
.ms-gs-cover { width: 82px; height: 122px; border-radius: 8px; overflow: hidden; background: #22252d; display: flex; align-items: center; justify-content: center;
  text-align: center; font-size: 10px; font-weight: 700; padding: 3px; box-sizing: border-box; }
.ms-gs-cover img { width: 100%; height: 100%; object-fit: cover; display: block; }
.ms-gs-name { font-size: 11px; font-weight: 700; line-height: 1.15; max-height: 2.3em; overflow: hidden; }
.ms-gs-item small { font-size: 10px; opacity: .65; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ms-gs-empty { padding: 14px 4px; opacity: .6; font-size: 13px; }

/* Painel em tela cheia (widgets) */
.ms-dpage-wrap { height: calc(100vh - 190px); box-sizing: border-box; padding: 0 16px; display: flex; flex-direction: column; min-height: 0; }
.ms-dpage { box-sizing: border-box; display: flex; flex-direction: column; min-height: 0; flex: 1; }
.ms-dpage * { box-sizing: border-box; min-width: 0; }
.ms-dp-head { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; padding: 4px 0 8px; }
.ms-dp-head h2 { margin: 0; font-size: 20px; letter-spacing: .4px; }
.ms-dp-spacer { flex: 1; }
.ms-dp-head .ms-glow.ms-on { box-shadow: 0 0 16px rgba(150,130,255,.75) !important; font-weight: 800 !important; }
.ms-refnav { align-items: center; gap: 8px; }
.ms-reflabel { min-width: 120px; text-align: center; font-size: 14px; font-weight: 800; letter-spacing: .3px; }
.ms-w .ms-vw { display: flex; flex-direction: column; }
.ms-vw-head { display: flex; align-items: center; gap: 12px; margin-bottom: 6px; }
.ms-vw-head .ms-chartp-title { margin: 0; }
.ms-vw-head > span { font-size: 12px; opacity: .65; }
.ms-vw-list { flex: 1; min-height: 0; overflow: hidden; display: flex; flex-direction: column; gap: 6px; }
.ms-vw-row { display: flex; align-items: center; gap: 10px; padding: 6px 10px; border-radius: 10px; background: rgba(255,255,255,.05); font-size: 13px; }
.ms-vw-name { flex: 1; min-width: 0; font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ms-vw-meta { font-size: 12px; opacity: .65; white-space: nowrap; }
.ms-dp-head .ms-own { height: 34px !important; min-height: 34px !important; margin: 0 !important; width: auto !important; display: flex !important; align-items: center !important; white-space: nowrap; font-size: 13px !important; }
.ms-dp-scroll { flex: 1; min-height: 0; overflow-y: auto; padding: 2px 2px 40px; height: 100%; }
.ms-dgrid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); grid-auto-rows: 116px; grid-auto-flow: row dense; gap: 10px; }
.ms-w { position: relative; min-width: 0; min-height: 0; overflow: hidden; border-radius: 16px; display: flex; flex-direction: column; }
.ms-w > .ms-panel, .ms-w > .ms-tiles { flex: 1; min-height: 0; overflow: hidden; margin: 0; }
.ms-w .ms-panel { padding: 12px; border-radius: 16px; }
.ms-w .ms-goal { display: flex; align-items: center; gap: 14px; }
.ms-w .ms-mini { display: flex; flex-direction: column; justify-content: center; }
.ms-w .ms-now { height: 100%; }
.ms-w .ms-chartp { display: flex; flex-direction: column; }
.ms-w .ms-chart { flex: 1; min-height: 0; display: flex; flex-direction: column; }
.ms-w .ms-chart:not(.compact) { flex-direction: row; }
.ms-w .ms-chart-plot svg { flex: 1 1 0; min-height: 0; width: 100%; height: 0; }
.ms-w .ms-chart svg { flex: 1 1 0; min-height: 0; width: 100%; height: 0; }
.ms-w .ms-gs { display: flex; flex-direction: column; }
.ms-w .ms-gs-row { flex: 1; min-height: 0; overflow-y: hidden; }
.ms-w .ms-next { overflow-y: auto; }
.ms-w .ms-top-list { overflow-y: auto; }
.ms-w .ms-ratio { flex: 1; min-height: 0; display: flex; align-items: center; gap: 18px; }
.ms-ratio svg { flex: 0 0 auto; height: 100%; max-height: 190px; aspect-ratio: 1; }
.ms-ratio-list { flex: 1; display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.ms-ratio-row { display: flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 700; }
.ms-ratio-row i { width: 10px; height: 10px; border-radius: 50%; flex: 0 0 auto; }
.ms-ratio-name { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.ms-ratio-name small { font-size: 11px; font-weight: 600; opacity: .6; }
.ms-ratio-row b { font-size: 20px; }
.ms-ratio-pct { min-width: 40px; text-align: right; font-size: 12px; opacity: .65; }
.ms-w .ms-wstatus { display: flex; align-items: stretch; }
.ms-w .ms-wstatus .ms-tiles { flex: 1; align-content: stretch; }
.ms-w .ms-tile { padding: 8px 10px; }
.ms-w.editing > .ms-panel { opacity: .55; pointer-events: none; }
.ms-w-edit { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px;
  border-radius: 16px; border: 2px dashed rgba(150,130,255,.7); background: rgba(8,10,24,.35); z-index: 3; }
.ms-w-name { font-size: 12px; font-weight: 800; letter-spacing: .8px; text-transform: uppercase; background: rgba(8,10,24,.85); padding: 3px 10px; border-radius: 10px; }
.ms-w-btns { display: flex; gap: 6px; }
.ms-w-btns .ms-own { width: 40px !important; min-width: 40px !important; height: 34px !important; min-height: 34px !important; padding: 0 !important; margin: 0 !important;
  display: flex !important; align-items: center !important; justify-content: center !important; font-size: 14px !important; }
`;

/** Tudo junto, para modais e telas. */
export const CSS_V011 = `
.ms-dc { display: grid; grid-template-columns: minmax(0, 1.9fr) minmax(0, 1fr); gap: 10px; height: calc(100vh - 150px); padding: 0 12px; box-sizing: border-box; overflow: hidden; --ms-h: 32px; }
.ms-dc > div { min-height: 0; min-width: 0; overflow-y: auto; overflow-x: hidden; padding: 4px 4px 28px; box-sizing: border-box; }
.ms-dc .ms-dcard { margin: 0 0 8px; padding: 8px; gap: 10px; }
.ms-dc .ms-dcard.target { border-color: rgba(255,255,255,.7); }
.ms-dc .ms-dcover { width: 52px; height: 76px; }
.ms-badge { flex: none; align-self: flex-start; font-size: 11px; padding: 3px 8px; border-radius: 999px; background: rgba(255,255,255,.14); white-space: nowrap; }
.ms-side { display: flex; flex-direction: column; gap: 6px; }
.ms-side-t, .ms-gp-t { font-size: 12px; font-weight: 700; opacity: .7; }
.ms-grid2 { display: grid !important; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 6px; }
.ms-dc .ms-own, .ms-gp .ms-own { min-width: 0 !important; width: 100% !important; min-height: var(--ms-h); height: auto !important; margin: 0 !important; padding: 2px 8px !important; font-size: 12px !important; line-height: 1.2; display: flex; align-items: center; justify-content: center; gap: 6px; box-sizing: border-box; }
.ms-win.ms-gp { --ms-h: 36px; display: grid; grid-template-columns: minmax(0, .9fr) minmax(0, 1.15fr) minmax(0, 1.1fr); gap: 14px; align-items: start; padding: 10px 14px !important; transition: box-shadow 300ms ease; }
.ms-win.ms-gp.live { box-shadow: inset 0 0 140px rgba(20,184,166,.38); border-color: rgba(20,184,166,.6) !important; }
.ms-gp .ms-col { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.ms-gp .ms-states .ms-btnrow { grid-auto-flow: row !important; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
.ms-gp .ms-win-panel { margin: 0; padding: 10px; gap: 6px; }
.ms-gp .ms-win-name { font-size: 19px; }
.ms-gp .ms-idd-head { min-height: 36px; }
.ms-chip { display: inline-block; font-size: 11px; padding: 2px 8px; margin: 2px 4px 0 0; border-radius: 999px; background: rgba(255,255,255,.14); }
.ms-chip.live { background: #14b8a6; color: #04201c; font-weight: 700; }
.ms-gp .ms-win-row.post { grid-template-columns: minmax(0, 1fr) 52px; }
.ms-cv-full { width: 100%; max-height: calc(100vh - 140px); overflow-y: auto; overflow-x: hidden; }
.ms-cv-full .ms-cv-grid { grid-template-columns: repeat(5, minmax(0, 1fr)); max-height: none; }
`;

export const CSS_COVER = `
.ms-cp { margin-top: 40px; height: calc(100vh - 80px); box-sizing: border-box; padding: 4px 16px; display: flex; flex-direction: column; gap: 6px; overflow: hidden; background: #12141f; --ms-h: 34px; }
.ms-cp-head { display: flex; align-items: center; gap: 10px; font-size: 12px; min-width: 0; }
.ms-cp-head b { font-size: 17px; }
.ms-cp-tabs { display: flex; justify-content: center; gap: 8px; }
.ms-cp .ms-own { min-width: 0 !important; width: auto !important; min-height: 34px; height: auto !important; margin: 0 !important; padding: 2px 12px !important; font-size: 12px !important; }
.ms-cp-body { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, 2.2fr) minmax(0, 1fr); gap: 12px; }
.ms-cp-main, .ms-cp-side { display: flex; flex-direction: column; gap: 6px; min-height: 0; overflow-y: auto; overflow-x: hidden; padding: 4px; }
.ms-cp-main > *, .ms-cp-side > * { flex: none; }
.ms-cp-search { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; gap: 6px; align-items: center; }
.ms-cp-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; padding: 4px; }
.ms-cp-tile { position: relative; min-width: 0; text-align: center; font-size: 10px; }
.ms-cp-tile img { width: 100%; aspect-ratio: 2 / 3; object-fit: cover; display: block; border-radius: 10px; border: 2px solid transparent; box-sizing: border-box; }
.ms-cp-tile.on img { border-color: #38bdf8; box-shadow: 0 0 12px #7c5cff; }
.ms-cp-tile.gpfocus img, .ms-cp-tile:focus-visible img { border-color: #fff; box-shadow: 0 0 14px #38bdf8; }
.ms-cp-tile i { position: absolute; top: 6px; right: 6px; width: 20px; height: 20px; line-height: 20px; border-radius: 50%; background: #38bdf8; color: #04121f; font-style: normal; }
.ms-cp-info { display: flex; flex-direction: column; font-size: 12px; padding: 8px 10px; border-radius: 12px; border: 1px solid rgba(255,255,255,.18); }
.ms-cp .ms-cp-apply { border: 1px solid #38bdf8 !important; background: linear-gradient(90deg, #2563eb, #7c5cff) !important; box-shadow: 0 0 10px #7c5cff88; color: #fff; font-weight: 700; }
.ms-cp-big { display: block; margin: 0 auto 8px; max-height: calc(100vh - 220px); max-width: 100%; border-radius: 10px; }
`;

export const CSS_VIDEO = `
.ms-vp { display: grid; grid-template-columns: minmax(0, 1fr) 162px; gap: 12px; align-items: center; }
.ms-vp .ms-btnrow { align-content: center; }
.ms-vp canvas { width: 162px; height: 288px; border-radius: 12px; border: 1px solid rgba(255,255,255,.3); background: #000; }
`;

export const CSS_TABS = `
.ms-page [class*="gamepadtabbedpage_Tab_"] { border: 1px solid rgba(255,255,255,.3) !important; text-transform: none !important; }
.ms-page [class*="gamepadtabbedpage_Tab_"][class*="Active"] { border-color: rgba(255,255,255,.65) !important; }
.ms-page [class*="gamepadtabbedpage_Tab_"].gpfocus { border-color: #7c9cff !important; }
`;

export const CSS_FIX = `
.ms-dc .ms-top .ms-own { height: 46px !important; min-height: 46px !important; }
.ms-rv-list .ms-opts { gap: 8px; }
.ms-rv-list .ms-opts .ms-own, .ms-rv-list .ms-fhead { margin: 0 !important; }
`;

export const CSS_EGG = `
.ms-sign-fixed.ms-sign-tap { pointer-events: auto; cursor: pointer; padding: 8px 12px; z-index: 5; }
.ms-sign.ms-sign-tap { padding: 16px 0 12px; cursor: pointer; }
.ms-sign-tap.gpfocus { opacity: .85 !important; }
.ms-egg { display: flex; flex-direction: column; align-items: center; gap: 6px; text-align: center; }
.ms-egg b { font-size: 22px; }
.ms-egg-art { width: 100%; height: auto; max-height: calc(100vh - 250px); }
`;

export const CSS_INSIGHT = `
.ms-w .ms-chartp { position: relative; }
.ms-expand.ms-own { position: absolute; top: 4px; right: 4px; z-index: 2; width: 30px !important; min-width: 30px !important; height: 26px !important; min-height: 26px !important; padding: 0 !important; margin: 0 !important; opacity: .65; }
.ms-expand.ms-own.gpfocus { opacity: 1; }
.ms-full { margin-top: 40px; height: calc(100vh - 80px); box-sizing: border-box; padding: 4px 16px; display: flex; flex-direction: column; gap: 8px; overflow: hidden; background: #12141f; }
.ms-full .ms-own { width: auto !important; min-width: 0 !important; height: auto !important; min-height: 30px; margin: 0 !important; padding: 2px 12px !important; font-size: 12px !important; }
.ms-row { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.ms-split { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, 1.8fr) minmax(0, 1fr); gap: 12px; }
.ms-split > div { min-height: 0; min-width: 0; overflow-y: auto; overflow-x: hidden; display: flex; flex-direction: column; gap: 5px; padding: 3px; }
.ms-split > div > * { flex: none; }
.ms-hbars { display: flex; align-items: stretch; gap: 2px; height: 210px; }
.ms-hbar { flex: 1; min-width: 0; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; border-radius: 4px; background: rgba(255,255,255,.05); font-size: 9px; }
.ms-hbar i { display: block; width: 100%; border-radius: 4px 4px 0 0; background: linear-gradient(0deg, #4b6bff, #b45cff); }
.ms-hbar.on, .ms-hbar.gpfocus { outline: 2px solid #38bdf8; }
.ms-line { display: flex; justify-content: space-between; gap: 8px; padding: 6px 10px; border-radius: 8px; background: rgba(255,255,255,.07); font-size: 12px; }
.ms-line.on { background: rgba(56,189,248,.22); }
.ms-line.gpfocus { outline: 2px solid #38bdf8; }
.ms-line > span:first-child { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ms-stack { flex: 1; display: flex; height: 8px; align-self: center; border-radius: 4px; overflow: hidden; background: rgba(255,255,255,.08); }
.ms-genre { display: grid; grid-template-columns: 130px minmax(0, 1fr) 64px; }
.ms-top3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; text-align: center; }
.ms-top3 div { padding: 6px; border-radius: 10px; border: 1px solid rgba(255,255,255,.25); font-size: 11px; }
.ms-top3 b { display: block; font-size: 14px; }
.ms-mini-genres { display: flex; flex-direction: column; gap: 4px; padding-top: 4px; }
.ms-sw { flex: 1; min-height: 0; min-width: 0; display: flex; flex-direction: column; gap: 6px; overflow: hidden; }
.ms-sw.wide { flex-direction: row; gap: 10px; }
.ms-sw-main { flex: 1; min-width: 0; min-height: 0; display: flex; flex-direction: column; gap: 3px; overflow: hidden; }
.ms-sw-legend { display: flex; flex-wrap: nowrap; gap: 10px; font-size: 10px; opacity: .9; white-space: nowrap; overflow: hidden; padding: 0 2px; }
.ms-sw-legend span { display: inline-flex; align-items: center; gap: 4px; }
.ms-sw-legend i { width: 8px; height: 8px; border-radius: 50%; display: inline-block; flex: none; }
.ms-sw-row { display: grid; grid-template-columns: minmax(0, 96px) minmax(30px, 1fr) auto 46px; align-items: center; gap: 8px; padding: 3px 8px; border-radius: 8px; background: rgba(255,255,255,.07); font-size: 12px; min-height: 22px; box-sizing: border-box; }
.ms-sw-name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 700; }
.ms-sw-val { white-space: nowrap; font-size: 11px; opacity: .85; text-align: right; }
.ms-sw-badge { font-size: 11px; font-weight: 800; text-align: right; white-space: nowrap; opacity: .6; }
.ms-sw-badge.good { color: #4ade80; opacity: 1; }
.ms-sw-badge.mid { color: #fbbf24; opacity: 1; }
.ms-sw-badge.high { color: #f87171; opacity: 1; }
.ms-sw-hls { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
.ms-sw-hls.col { grid-template-columns: minmax(0, 1fr); width: 38%; max-width: 250px; flex: none; gap: 5px; }
.ms-sw-hl { min-width: 0; padding: 3px 8px; border-radius: 10px; border: 1px solid var(--ms-line); background: rgba(255,255,255,.06); text-align: left; box-sizing: border-box; }
.ms-sw-hl.played { border-color: rgba(56,189,248,.7); }
.ms-sw-hl small, .ms-sw-hl b, .ms-sw-hl span { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ms-sw-hl small { font-size: 10px; opacity: .85; }
.ms-sw-hl b { font-size: 13px; }
.ms-sw-hl span { font-size: 10px; opacity: .8; }
`;


export const CSS_V016 = `
/* Recap em tela cheia */
.ms-rcp { gap: 10px; }
.ms-rcp * { box-sizing: border-box; min-width: 0; }
.ms-rcp-head { display: flex; align-items: center; gap: 12px; flex: none; }
.ms-rcp-ico { font-size: 30px; }
.ms-rcp-head b { display: block; font-size: 22px; line-height: 1.1; }
.ms-rcp-head small { opacity: .75; font-size: 13px; }
.ms-rcp-body { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, .85fr) minmax(0, 1.2fr) auto; gap: 14px; }
.ms-rc-left { border-radius: 18px; border: 2px solid rgba(150,130,255,.7); box-shadow: 0 0 22px rgba(124,92,255,.35); padding: 14px; background: rgba(12,14,28,.7); display: flex; flex-direction: column; gap: 10px; overflow: hidden; min-height: 0; }
.ms-rc-year { font-size: 24px; font-weight: 800; }
.ms-rc-nums { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; text-align: center; padding-bottom: 8px; border-bottom: 1px solid var(--ms-line); }
.ms-rc-nums b { display: block; font-size: 22px; white-space: nowrap; }
.ms-rc-nums small { opacity: .75; font-size: 12px; }
.ms-rc-sub { font-size: 13px; opacity: .8; font-weight: 700; }
.ms-rc-covers { display: flex; gap: 8px; overflow: hidden; }
.ms-rc-cover { flex: 1 1 0; max-width: 92px; aspect-ratio: 2 / 3; position: relative; border-radius: 8px; overflow: hidden; background: #22252d; display: flex; align-items: center; justify-content: center; font-size: 10px; text-align: center; }
.ms-rc-cover img { width: 100%; height: 100%; object-fit: cover; display: block; }
.ms-rc-cover small { position: absolute; left: 3px; bottom: 3px; padding: 1px 5px; border-radius: 8px; background: rgba(0,0,0,.72); font-size: 10px; white-space: nowrap; }
.ms-rc-goal { font-size: 13px; font-weight: 700; margin-top: auto; }
.ms-rc-bar { display: block; height: 8px; border-radius: 4px; background: rgba(255,255,255,.12); overflow: hidden; margin-top: 6px; }
.ms-rc-bar i { display: block; height: 100%; background: linear-gradient(90deg, #4b6bff, #b45cff); }
.ms-rc-right { display: flex; flex-direction: column; gap: 4px; min-height: 0; overflow-y: auto; padding: 2px 4px; }
.ms-rc-right > * { flex: none; }
.ms-rc-step { display: grid !important; grid-template-columns: 44px minmax(0, 1fr) 44px; gap: 6px; }
.ms-rcp .ms-rc-step .ms-own { min-width: 0 !important; height: 36px !important; min-height: 36px !important; padding: 0 8px !important; font-size: 14px !important; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ms-rc-pvbox { display: flex; justify-content: center; align-items: flex-start; min-height: 0; }
.ms-rc-pvbox canvas { height: 56vh; aspect-ratio: 9 / 16; border-radius: 12px; border: 1px solid rgba(255,255,255,.3); background: #000; }
.ms-rc-pv { display: flex; justify-content: center; }
.ms-rc-pv canvas { height: 64vh; aspect-ratio: 9 / 16; border-radius: 12px; border: 1px solid rgba(255,255,255,.3); background: #000; }
.ms-rc-act { margin-top: auto; display: grid !important; grid-template-columns: 1.5fr 1fr 1fr; gap: 8px; flex: none; }
.ms-rcp .ms-rc-act .ms-own { min-height: 44px !important; font-size: 14px !important; }
.ms-rc-act .ms-rc-main { box-shadow: 0 0 18px rgba(124,92,255,.8) !important; font-weight: 800 !important; }
.ms-rc-src { display: grid !important; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 8px; flex: none; }
.ms-rcp .ms-rc-src .ms-own { min-height: 40px !important; height: 40px !important; padding: 0 8px !important; font-size: 14px !important; white-space: nowrap !important; overflow: hidden; text-overflow: ellipsis; }
.ms-rcp .ms-rc-right > .ms-own { min-height: 40px !important; height: 40px !important; font-size: 14px !important; white-space: nowrap !important; }
.ms-rvx { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 14px; align-items: start; }
.ms-rvx .ms-rc-right { overflow: visible; padding: 2px 4px; }
.ms-rvx .ms-rc-act { margin-top: 10px; }
.ms-rvx .ms-rc-pvbox canvas { height: 46vh; }
.ms-rvx-title { grid-column: 1 / -1; }

/* Estilos de jogo */
.ms-sty-title { font-size: 16px; margin-right: 8px; }
.ms-sty .ms-top3 { gap: 8px; }
.ms-hl { padding: 8px 10px !important; border-radius: 12px !important; text-align: center; border: 1px solid var(--ms-line) !important; background: rgba(255,255,255,.06); min-width: 0; }
.ms-hl.played { border-color: rgba(56,189,248,.7) !important; box-shadow: 0 0 12px rgba(56,189,248,.3); }
.ms-hl small { display: block; font-size: 11px; opacity: .85; }
.ms-hl b { display: block; font-size: 17px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ms-hl span { font-size: 11px; opacity: .75; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: block; }
.ms-sty-split { grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); }
.ms-sty-split > .ms-panel, .ms-hrs-split > .ms-panel { padding: 10px; border-radius: 14px; border: 1px solid var(--ms-line); background: rgba(8,10,24,.55); }
.ms-sg { display: grid; grid-template-columns: 96px minmax(0, 1fr) auto; align-items: center; gap: 8px; }
.ms-sg > span:first-child { display: flex; align-items: center; gap: 6px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ms-sg > span:last-child, .ms-hg > span:last-child { white-space: nowrap; font-weight: 700; }
.ms-dot { display: inline-block; flex: none; width: 8px; height: 8px; border-radius: 50%; }
.ms-sg-bar { display: block; height: 8px; border-radius: 4px; background: rgba(255,255,255,.1); overflow: hidden; }
.ms-sg-bar i { display: block; height: 100%; border-radius: 4px; }
.ms-sty-name { font-size: 20px; }
.ms-sty-total { font-size: 12px; opacity: .8; }
.ms-chips { display: flex; flex-wrap: wrap; gap: 4px; }
.ms-pill { display: inline-block; padding: 1px 8px; border-radius: 10px; border: 1px solid rgba(255,255,255,.3); font-size: 11px; font-weight: 700; white-space: nowrap; align-self: flex-start; }
.ms-risk.none, .ms-risk.low { border-color: #22c55e; color: #86efac; }
.ms-risk.mid { border-color: #f59e0b; color: #fcd34d; }
.ms-risk.high { border-color: #ef4444; color: #fca5a5; }
.ms-adv { font-size: 12px; font-weight: 700; }
.ms-adv.avoid { color: #fca5a5; }
.ms-adv.careful { color: #fcd34d; }
.ms-adv.good { color: #86efac; }
.ms-adv.neutral { opacity: .75; }
.ms-sg-game { display: grid; grid-template-columns: minmax(0, 1fr) auto 72px; gap: 8px; }
.ms-sg-game > span:last-child { text-align: right; }

/* Horas jogadas */
.ms-hrs-total { font-size: 20px; }
.ms-hrs-sub { font-size: 12px; opacity: .75; }
.ms-hrs .ms-hbars { height: 220px; margin-top: 14px; position: relative; }
.ms-avgline { position: absolute; left: 0; right: 0; border-top: 1px dashed rgba(255,255,255,.45); pointer-events: none; }
.ms-hrs .ms-hbar { background: transparent; justify-content: flex-start; font-size: 10px; position: relative; }
.ms-hrs .ms-hbar.on { background: rgba(56,189,248,.12); }
.ms-hbar-fill { flex: 1; width: 100%; min-height: 0; position: relative; display: flex; align-items: flex-end; }
.ms-hbar-tip { position: absolute; left: 50%; transform: translateX(-50%); font-style: normal; font-size: 11px; font-weight: 800; padding: 1px 6px; border-radius: 6px; background: rgba(120,110,200,.85); white-space: nowrap; z-index: 2; }
.ms-hrs .ms-hbar small { height: 14px; font-size: 10px; opacity: .8; }
.ms-hrs-head { display: flex; justify-content: space-between; align-items: center; font-size: 12px; }
.ms-hg { display: grid; grid-template-columns: 96px minmax(0, 1fr) auto; align-items: center; gap: 8px; padding: 4px 8px; }
.ms-hg-cover { display: block; width: 96px; height: 45px; border-radius: 6px; overflow: hidden; background: #22252d; }
.ms-hg-cover img { width: 100%; height: 100%; object-fit: cover; display: block; }
.ms-hg.on { outline: 2px solid #38bdf8; }

/* Visão geral: cabeçalho com o botão ⤢ alinhado, sem cortes na base, bordas e botões iguais */
.ms-chartp-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 28px; margin-bottom: 6px; }
.ms-w .ms-chartp-head .ms-chartp-title { margin: 0; flex: 1; min-width: 0; }
.ms-w .ms-chartp-head .ms-expand.ms-own { position: static !important; flex: none; width: 30px !important; min-width: 30px !important; height: 28px !important; min-height: 28px !important; margin: 0 !important; padding: 0 !important; opacity: .85; }
.ms-w .ms-chartp-title { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ms-w .ms-panel { border: 1px solid var(--ms-line); overflow: hidden; }
.ms-w .ms-mini small, .ms-w .ms-mini b { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ms-w .ms-mini-genres { overflow: hidden; gap: 4px; flex: 1; min-height: 0; }
.ms-w .ms-mini-genres .ms-line { flex: none; }
.ms-w .ms-genre { grid-template-columns: minmax(0, 120px) minmax(0, 1fr) 56px; align-items: center; }
.ms-w .ms-genre > span:last-child { text-align: right; white-space: nowrap; }
.ms-w .ms-top-list { padding-bottom: 2px; }
.ms-w .ms-top-row { min-height: 28px; }
.ms-w .ms-gs-row { padding-bottom: 2px; }
.ms-w .ms-chart-empty { padding: 4px 0; }
.ms-w .ms-vw-list { overflow: hidden; min-height: 0; }
.ms-w .ms-gs-tabs .ms-own, .ms-w .ms-vw-head .ms-own, .ms-w .ms-goal .ms-own { height: 30px !important; min-height: 30px !important; padding: 0 14px !important; margin: 0 !important; font-size: 12px !important; display: flex !important; align-items: center !important; justify-content: center !important; white-space: nowrap; }
/* v0.17.6: modo Editar sem sobreposição, estado vazio de Para decidir, métricas das horas */
.ms-w.editing > .ms-panel, .ms-w.editing > .ms-tiles { padding-top: 46px; opacity: .6; }
.ms-w-edit { inset: 0 0 auto 0; height: auto; flex-direction: row; justify-content: flex-end; align-items: center; gap: 8px; padding: 6px 8px; background: rgba(8,10,24,.72); border-radius: 16px 16px 0 0; border-width: 0 0 1px 0; border-bottom: 1px dashed rgba(150,130,255,.7); }
.ms-w-edit .ms-w-name { margin-right: auto; max-width: 55%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; background: none; padding: 0 4px; }
.ms-w-btns .ms-own { width: 34px !important; min-width: 34px !important; height: 30px !important; min-height: 30px !important; font-size: 13px !important; }
.ms-empty-rich { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 28px 16px; }
.ms-empty-rich .ms-empty-ico { font-size: 54px; opacity: .8; }
.ms-empty-rich b { font-size: 18px; opacity: 1; }
.ms-empty-btns { display: flex; gap: 10px; margin-top: 8px; }
.ms-hrs-sub { display: flex; flex-wrap: wrap; gap: 4px 18px; }
.ms-hrs-sub > span { white-space: nowrap; }
`;


const CSS_V01711 = `
/* v0.17.11: menu rápido espaçado e sem cortes */
.ms-qam .ms-dash { gap: 14px; }
.ms-dash.compact .ms-tiles { gap: 12px; }
.ms-dash.compact .ms-tile { padding: 10px 12px; min-height: 58px; }
.ms-dash.compact .ms-tile small { white-space: normal; overflow: visible; text-overflow: clip; line-height: 1.2; overflow-wrap: anywhere; }
.ms-dash.compact .ms-now b, .ms-dash.compact .ms-mini b, .ms-dash.compact .ms-mini small, .ms-dash.compact .ms-panel h3, .ms-dash.compact .ms-panel p {
  white-space: normal; overflow: visible; text-overflow: clip; overflow-wrap: anywhere; line-height: 1.25; }
.ms-dash.compact .ms-panel { margin-bottom: 2px; }
.ms-qam .ms-topic { margin-top: 8px; }
/* Live service: horas nas barras e selo de platinado */
.ms-hbar-fill i.live { position: absolute; left: 0; bottom: 0; width: 100%; border-radius: 0; background: #14b8a6; opacity: .95; }
.ms-chip.plat { background: linear-gradient(135deg, #f3f7fb, #b9c4d1); color: #1b2430; font-weight: 700; opacity: .85; font-size: 11px; }
.ms-card.plat { box-shadow: 0 0 0 1px rgba(223,230,238,.55), 0 0 14px rgba(223,230,238,.35); }
.ms-card.plat .ms-cover::after { content: ""; position: absolute; inset: 0; pointer-events: none; border-radius: inherit;
  background: linear-gradient(115deg, transparent 35%, rgba(255,255,255,.28) 48%, transparent 62%); background-size: 250% 100%;
  animation: ms-plat-shine 4.5s ease-in-out infinite; }
@keyframes ms-plat-shine { 0% { background-position: 130% 0; } 60%, 100% { background-position: -130% 0; } }
.ms-platbadge { position: absolute; bottom: 5px; right: 6px; font-size: 12px; padding: 0 4px; border-radius: 4px; background: rgba(20,24,31,.7); opacity: .9; }
@media (prefers-reduced-motion: reduce) { .ms-card.plat .ms-cover::after { animation: none; } }
/* topo do Painel (v0.17.21): período em segmento, data em pílula e ações na 2ª linha */
.ms-dp-head { row-gap: 10px; }
.ms-dp-head .ms-dp-spacer { flex: 0 0 100%; height: 0; order: 1; }
.ms-dp-head .ms-dp-actions { order: 2; gap: 8px; }
.ms-dp-head .ms-own { height: 36px !important; min-height: 36px !important; }
.ms-dp-head .ms-pseg { gap: 2px; padding: 3px; border-radius: 18px; border: 1px solid var(--ms-line); background: rgba(0,0,0,.28); }
.ms-dp-head .ms-pseg .ms-own.ms-glow { background: transparent !important; border: 1px solid transparent !important; box-shadow: none !important; border-radius: 15px !important; padding: 0 20px !important; height: 32px !important; min-height: 32px !important; opacity: .85; }
.ms-dp-head .ms-pseg .ms-own.ms-glow.ms-on { background: rgba(255,255,255,.17) !important; opacity: 1; font-weight: 800 !important; }
.ms-dp-head .ms-refnav { gap: 0; padding: 0 3px; min-width: 300px; border-radius: 18px; border: 1px solid var(--ms-line); background: rgba(255,255,255,.07); }
.ms-dp-head .ms-refnav .ms-reflabel { flex: 1; min-width: 160px; }
.ms-dp-head .ms-refnav .ms-own.ms-glow { background: transparent !important; border: 1px solid transparent !important; box-shadow: none !important; padding: 0 14px !important; height: 32px !important; min-height: 32px !important; border-radius: 15px !important; font-size: 18px !important; }
.ms-dp-head .ms-pseg .ms-own.ms-glow.gpfocus, .ms-dp-head .ms-pseg .ms-own.ms-glow:focus-visible,
.ms-dp-head .ms-refnav .ms-own.ms-glow.gpfocus, .ms-dp-head .ms-refnav .ms-own.ms-glow:focus-visible { background: rgba(255,255,255,.22) !important; box-shadow: 0 0 0 2px #7f9bff, 0 0 14px rgba(124,140,255,.75) !important; }
.ms-dp-head .ms-dp-actions .ms-own.ms-glow:not(.ms-rc-hl):not(.ms-on) { background: rgba(255,255,255,.08) !important; border: 1px solid rgba(255,255,255,.22) !important; box-shadow: none !important; }
.ms-dp-head .ms-dp-actions .ms-own.ms-glow.ms-rc-hl { background: linear-gradient(#141a3a, #141a3a) padding-box, linear-gradient(90deg, #59b4ff, #d08cff) border-box !important; border: 2px solid transparent !important; box-shadow: 0 0 14px rgba(110,150,255,.55) !important; font-weight: 800 !important; }
.ms-dp-head .ms-dp-actions .ms-own.ms-glow.gpfocus, .ms-dp-head .ms-dp-actions .ms-own.ms-glow:focus-visible { box-shadow: 0 0 0 2px #7f9bff, 0 0 16px rgba(124,140,255,.8) !important; }
/* ordem das abas (modal do menu rápido) */
.ms-tord { display: flex; flex-direction: column; gap: 8px; padding: 4px 6px; }
.ms-tord-row { display: grid; grid-template-columns: 34px minmax(0, 1fr) 48px 48px; gap: 8px; align-items: center; }
.ms-tord-n { text-align: center; font-weight: 800; opacity: .7; }
.ms-tord-row .ms-own { height: 40px !important; min-height: 40px !important; padding: 0 8px !important; }
/* avaliação (v0.17.22): botões fixos na coluna da direita; só a lista rola */
.ms-rvm { padding: 0 6px 4px; }
.ms-rvm * { box-sizing: border-box; min-width: 0; }
.ms-rvm-hw { text-align: center; font-size: 12px; opacity: .7; padding: 6px 8px 8px; border-bottom: 1px solid var(--ms-line); margin-bottom: 8px; letter-spacing: .2px; }
.ms-rvm-grid { display: grid; grid-template-columns: minmax(0, 1fr) 190px; gap: 14px; align-items: start; }
.ms-rvm-side { grid-column: 2; grid-row: 1; display: flex; flex-direction: column; gap: 10px; padding-top: 6px; }
.ms-rvm-main { grid-column: 1; grid-row: 1; min-height: 0; }
.ms-rvm .ms-rv-title { padding: 4px 2px 8px; }
.ms-rvm .ms-rv-title b { white-space: normal; overflow: visible; text-overflow: clip; overflow-wrap: anywhere; line-height: 1.2; }
.ms-rvm .ms-rv-list { max-height: calc(100vh - 235px); overflow-y: auto; padding: 4px 6px 24px; border-radius: 18px; border: 1px solid var(--ms-line); background: rgba(8,10,22,.35); }
.ms-rvm .ms-rv-sh { overflow-wrap: anywhere; }
.ms-rvm .ms-rvo { width: 100% !important; display: flex !important; align-items: center; justify-content: flex-start !important; text-align: left !important; height: auto !important; min-height: 44px !important; padding: 8px 14px !important; font-size: 14px !important; white-space: normal !important; overflow-wrap: anywhere; line-height: 1.25; border-radius: 16px !important; border: 1px solid rgba(255,255,255,.2) !important; background: linear-gradient(135deg, rgba(255,255,255,.10), rgba(255,255,255,.03)) !important; color: #fff !important; }
.ms-rvm .ms-rvo.ms-on { background: linear-gradient(135deg, rgba(47,63,152,.9), rgba(95,58,168,.85)) !important; border-color: rgba(160,175,255,.8) !important; font-weight: 700 !important; }
.ms-rvm .ms-rvb { width: 100% !important; height: 52px !important; min-height: 52px !important; padding: 0 10px !important; display: flex !important; align-items: center; justify-content: center; border-radius: 16px !important; font-size: 15px !important; font-weight: 700 !important; white-space: nowrap; border: 1px solid transparent !important; color: #fff !important; transition: box-shadow .15s, background .15s; }
.ms-rvm .ms-rvb-post { background: linear-gradient(135deg, rgba(60,84,140,.85), rgba(38,52,92,.85)) !important; border-color: rgba(150,175,255,.55) !important; }
.ms-rvm .ms-rvb-post.ms-ready { background: linear-gradient(135deg, #1f9d55, #157a40) !important; border-color: #4ade80 !important; box-shadow: 0 0 12px rgba(74,222,128,.45) !important; }
.ms-rvm .ms-rvb-save { background: linear-gradient(135deg, rgba(20,90,80,.55), rgba(15,60,56,.55)) !important; border-color: rgba(94,234,212,.4) !important; color: #b7f3e8 !important; }
.ms-rvm .ms-rvb-save.ms-has { background: linear-gradient(135deg, rgba(20,130,112,.85), rgba(14,92,84,.85)) !important; border-color: #5eead4 !important; color: #eafffb !important; box-shadow: 0 0 10px rgba(94,234,212,.35) !important; }
.ms-rvm .ms-rvb-reset { background: linear-gradient(135deg, rgba(120,70,50,.4), rgba(80,46,36,.4)) !important; border-color: rgba(251,146,100,.35) !important; color: #f5b79a !important; }
.ms-rvm .ms-rvb-reset.ms-has { background: linear-gradient(135deg, rgba(150,80,52,.6), rgba(104,54,38,.6)) !important; border-color: rgba(251,146,100,.75) !important; color: #ffd2bd !important; }
.ms-rvm .ms-rvb-reset.ms-armed { background: linear-gradient(135deg, #c2410c, #9a2f0a) !important; border-color: #fdba74 !important; color: #fff !important; box-shadow: 0 0 14px rgba(251,146,60,.65) !important; }
.ms-rvm .ms-rvb-close { background: linear-gradient(135deg, rgba(255,255,255,.10), rgba(255,255,255,.04)) !important; border-color: rgba(255,255,255,.22) !important; color: #e6e9f2 !important; }
.ms-rvm .ms-rvb.gpfocus, .ms-rvm .ms-rvb:focus-visible, .ms-rvm .ms-rvo.gpfocus, .ms-rvm .ms-rvo:focus-visible { border-color: #5fd4ff !important; box-shadow: 0 0 0 2px #5fd4ff, 0 0 18px rgba(95,212,255,.75) !important; filter: brightness(1.15); }
/* menu rápido: estados do jogo em 2x2, sem cortar o nome (v0.17.23) */
.ms-detail .ms-btnrow.g2 .ms-own { font-size: 14px !important; padding: 0 8px !important; }
/* regras (v0.17.25): filtro automático por tópicos, separado das sugestões */
.ms-rules-sep { height: 1px; margin: 16px 0 10px; background: var(--ms-line); }
.ms-rv-title.ms-rules-auto b { color: #5fd4ff; }
.ms-rv-title.ms-rules-decide b { color: #fbbf24; }
.ms-topic { display: flex; flex-direction: column; gap: 8px; border: 1px solid var(--ms-line); border-radius: 16px; padding: 10px 10px 12px; margin: 8px 0; background: rgba(255,255,255,.03); }
.ms-topic-h { display: flex; flex-direction: column; gap: 2px; padding: 0 4px; }
.ms-topic-h b { font-size: 15px; }
.ms-topic-h span, .ms-topic-note { font-size: 12px; opacity: .72; line-height: 1.35; }
.ms-topic-note { padding: 0 4px; }
.ms-topic-rule { display: flex; flex-direction: column; gap: 8px; padding-top: 6px; border-top: 1px solid var(--ms-line); }
.ms-topic-rule:first-of-type { border-top: none; padding-top: 0; }
`;

export const CSS_BATCH = `
.ms-bbar { position: sticky; top: 0; z-index: 6; display: flex; align-items: center; gap: 8px; margin: 0 6px 10px; padding: 8px 12px;
  border-radius: 12px; background: linear-gradient(135deg, rgba(30,70,110,.92), rgba(16,30,52,.94)); border: 1px solid rgba(90,180,255,.45);
  box-shadow: 0 0 12px rgba(56,166,255,.18), 0 6px 16px rgba(0,0,0,.4); }
.ms-bbar-t { flex: 1 1 auto; min-width: 0; display: flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 600;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ms-bbar-t svg, .ms-bpanel-h svg { color: #5ab4ff; flex: none; }
.ms-bbar .ms-own { flex: none; height: 32px !important; min-height: 32px !important; padding: 0 12px !important; font-size: 13px !important; }
.ms-bcheck { position: absolute; top: 8px; right: 8px; z-index: 4; width: 24px; height: 24px; border-radius: 6px; box-sizing: border-box;
  border: 2px solid rgba(255,255,255,.75); background: rgba(20,24,32,.55); color: #fff; font-size: 15px; font-weight: 900;
  display: flex; align-items: center; justify-content: center; pointer-events: none; }
.ms-bcheck.on { border-color: #4fb3ff; background: #2a8cff; box-shadow: 0 0 8px rgba(56,166,255,.6); }
.ms-selmode .ms-card .ms-rib, .ms-selmode .ms-card .ms-status, .ms-selmode .ms-card .ms-info { display: none; }
.ms-selmode .ms-spine .ms-bcheck { top: 6px; right: 50%; transform: translateX(50%); width: 20px; height: 20px; font-size: 13px; }
.ms-cell.ms-sel .ms-card, .ms-cell.ms-sel .ms-spine { outline: 3px solid #38a6ff; outline-offset: 2px; box-shadow: 0 0 16px rgba(56,166,255,.55); }
.ms-cell.ms-selmode:not(.ms-sel) .ms-card img { filter: saturate(.75) brightness(.85); }
.ms-bpanel { display: flex; flex-direction: column; gap: 10px; padding: 12px; border-radius: 14px; background: rgba(20,24,34,.72);
  border: 1px solid rgba(255,255,255,.12); }
.ms-bpanel-h { display: flex; align-items: center; gap: 8px; font-size: 14px; letter-spacing: .5px; padding-bottom: 8px;
  border-bottom: 1px solid rgba(255,255,255,.12); }
.ms-bpanel-h span { color: #5ab4ff; font-weight: 700; }
.ms-bpanel-sub { font-size: 13px; opacity: .75; }
.ms-bgrid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.ms-bgrid .ms-own { width: 100% !important; min-width: 0 !important; height: 38px !important; min-height: 38px !important; padding: 0 6px !important;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ms-bpanel .ms-glow { justify-content: center; }
.ms-bpanel-rule { height: 1px; background: rgba(255,255,255,.12); margin: 2px 0; }
`;

/* v0.17.28: layout aprovado da estante (Minha coleção e Baú) */
export const CSS_SHELF_LOOK = `
.ms-sidecard { margin: 2px 4px 12px 0; padding: 14px !important; border-radius: 16px; background: rgba(22,26,38,.78);
  border: 1px solid rgba(255,255,255,.12); box-shadow: 0 8px 22px rgba(0,0,0,.35); align-self: flex-start; max-height: calc(100% - 14px); box-sizing: border-box; }
.ms-sidecard .ms-bpanel { padding: 0; background: transparent; border: none; }
.ms-gring { display: flex; align-items: center; gap: 14px; }
.ms-gring svg { width: 92px; height: 92px; flex: none; filter: drop-shadow(0 0 8px rgba(59,108,255,.4)); }
.ms-gring-txt { min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.ms-gring-n b { font-size: 34px; font-weight: 800; line-height: 1; }
.ms-gring-n span { font-size: 18px; opacity: .7; margin-left: 4px; }
.ms-gring-l { font-size: 12px; font-weight: 700; letter-spacing: .6px; opacity: .85; }
.ms-gring-m { font-size: 12px; opacity: .6; }
.ms-side-rule { height: 1px; background: rgba(255,255,255,.12); margin: 2px 0; flex: none; }
.ms-side-col { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.ms-side-col .ms-side-cap { margin-top: 0; }
.ms-tools { display: flex; flex-direction: column; gap: 8px; padding: 8px; border-radius: 12px; background: rgba(255,255,255,.04); }
.ms-tools .ms-own { width: 100% !important; justify-content: center; gap: 8px; }
.ms-card { border-radius: 12px; overflow: hidden; }
.ms-card .ms-cover { top: 0; border-radius: 12px; }
.ms-card .ms-rib { position: absolute; top: 8px; left: 8px; z-index: 3; height: 20px; line-height: 20px; padding: 0 7px;
  border-radius: 5px; font-size: 10px; max-width: 60px; box-shadow: 0 1px 4px rgba(0,0,0,.5); }
.ms-card .ms-status { top: 8px; right: 8px; z-index: 3; padding: 2px 7px; border-radius: 5px; max-width: 78px; }
.ms-card .ms-livebadge { top: 34px; left: 8px; z-index: 3; }
.ms-card .ms-info { left: 8px; right: 8px; bottom: 8px; padding: 5px 9px; border-radius: 8px; background: rgba(16,18,26,.82);
  border: 1px solid rgba(255,255,255,.1); z-index: 3; }
`;

/* v0.17.29: painel lateral da estante (correção aprovada), modo Lista e Meu Sonho */
export const CSS_DREAM = `
.ms-sidecard > .ms-own.ms-glow { width: 100% !important; height: 44px !important; min-height: 44px !important; border-radius: 10px !important;
  display: flex !important; align-items: center; justify-content: center; gap: 10px; font-weight: 600 !important;
  background: rgba(255,255,255,.04) !important; border: 1px solid rgba(255,255,255,.16) !important; box-shadow: none !important; color: #e8edf5 !important; }
.ms-sidecard > .ms-own.ms-glow.ms-on { background: rgba(255,255,255,.10) !important; border-color: rgba(255,255,255,.32) !important; }
.ms-sidecard > .ms-own.ms-glow.ms-tone-primary { border: 2px solid #3ec6ff !important; background: rgba(62,198,255,.09) !important; box-shadow: 0 0 10px rgba(62,198,255,.28) !important; }
.ms-sidecard > .ms-own.ms-glow.ms-tone-blue { border: 1px solid #5a9be0 !important; background: linear-gradient(135deg, #3d78c4, #2c5f9e) !important; color: #fff !important; }
.ms-sidecard > .ms-own.ms-glow.ms-tone-warn, .ms-modal .ms-own.ms-glow.ms-tone-warn { border: 1px solid rgba(214,120,50,.7) !important; background: rgba(120,55,18,.38) !important; color: #ffb27a !important; }
.ms-sidecard > .ms-own.ms-glow.gpfocus, .ms-sidecard > .ms-own.ms-glow:focus-visible { box-shadow: 0 0 0 2px #5fd0ff, 0 0 14px rgba(95,208,255,.55) !important; }
.ms-sidecard .ms-side-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.ms-seg3 { display: flex; gap: 2px; padding: 3px; border-radius: 10px; background: rgba(0,0,0,.28); border: 1px solid rgba(255,255,255,.12); }
.ms-seg3 .ms-own { min-width: 40px !important; width: 40px !important; height: 32px !important; min-height: 32px !important; padding: 0 !important;
  border-radius: 8px !important; display: flex !important; align-items: center; justify-content: center; background: transparent !important; border: none !important; box-shadow: none !important; }
.ms-seg3 .ms-own.ms-on { background: rgba(255,255,255,.16) !important; }
.ms-seg3 .ms-own.gpfocus { box-shadow: 0 0 0 2px #5fd0ff !important; }
.ms-grid.ms-grid-list { background: none !important; }
.ms-cell.ms-list-cell { width: 100% !important; height: 70px !important; contain-intrinsic-size: 600px 70px; }
.ms-lrow { position: absolute; inset: 4px 6px; display: flex; align-items: center; gap: 12px; padding: 6px 12px; border-radius: 10px;
  background: rgba(255,255,255,.04); border: 1px solid rgba(255,255,255,.09); }
.ms-lrow.gpfocus { border-color: #5fd0ff; box-shadow: 0 0 12px rgba(95,208,255,.45); background: rgba(95,208,255,.08); }
.ms-cell.ms-sel .ms-lrow { border: 2px solid #38a6ff; }
.ms-lcover { width: 36px; height: 54px; border-radius: 5px; overflow: hidden; flex: none; }
.ms-lcover img { width: 100%; height: 100%; object-fit: cover; }
.ms-ltxt { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
.ms-ltxt b { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 14px; }
.ms-ltxt span { font-size: 12px; opacity: .75; }
.ms-lrib { font-style: normal; font-size: 10px; font-weight: 800; padding: 1px 6px; border-radius: 4px; color: #fff; margin-right: 4px; }
.ms-lstatus { flex: none; font-size: 11px; font-weight: 800; padding: 3px 8px; border-radius: 5px; margin-right: 26px; }
.ms-selmode .ms-lrow .ms-lstatus { display: none; }
.ms-dhead { display: flex; align-items: center; gap: 10px; font-size: 18px; color: #6fe0ff; }
.ms-dhead svg { color: #4fd6ff; }
.ms-dsum { padding: 12px; border-radius: 12px; background: rgba(0,0,0,.22); border: 1px solid rgba(255,255,255,.10); display: flex; flex-direction: column; gap: 8px; }
.ms-dsum-t { font-size: 14px; font-weight: 600; }
.ms-dsum .ms-gring svg { width: 72px; height: 72px; filter: none; }
.ms-dtotal { font-size: 26px !important; }
.ms-dsave { color: #4ade80; font-size: 13px; font-weight: 700; }
.ms-dsub { font-size: 14px; font-weight: 600; }
.ms-dchips { display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none; }
.ms-dchip.ms-own { flex: none; width: auto !important; min-width: 0 !important; height: 32px !important; min-height: 32px !important; padding: 0 12px !important;
  border-radius: 16px !important; font-size: 12px !important; background: rgba(255,255,255,.05) !important; border: 1px solid rgba(255,255,255,.18) !important; white-space: nowrap; }
.ms-dchip.ms-own.ms-on { background: rgba(255,255,255,.16) !important; border-color: rgba(255,255,255,.4) !important; }
.ms-dchip.ms-own.gpfocus { box-shadow: 0 0 0 2px #5fd0ff !important; }
.ms-dattr.ms-own { background: transparent !important; border: none !important; box-shadow: none !important; font-size: 11px !important; opacity: .6; min-height: 24px !important; padding: 0 !important; }
.ms-dwarn { margin: 0 6px 10px; padding: 8px 12px; border-radius: 10px; font-size: 13px; background: rgba(224,184,96,.12); border: 1px solid rgba(224,184,96,.35); color: #f1d494;
  display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.ms-dlink.ms-own { width: auto !important; min-width: 0 !important; height: 30px !important; min-height: 30px !important; padding: 0 12px !important; font-size: 12px !important; }
.ms-dempty { padding: 40px 20px; text-align: center; opacity: .75; }
.ms-dmcard .ms-cover { top: 0; }
.ms-drib { position: absolute; top: 8px; right: 8px; z-index: 3; font-size: 10px; font-weight: 800; letter-spacing: .3px; padding: 2px 7px; border-radius: 5px;
  background: rgba(40,120,200,.9); color: #fff; text-transform: uppercase; }
.ms-dblock { display: flex; flex-direction: column; gap: 12px; }
.ms-dblock-head { display: flex; gap: 14px; align-items: flex-start; }
.ms-dblock-cover { width: 190px; aspect-ratio: 460 / 215; border-radius: 10px; overflow: hidden; flex: none; background: #14181f; }
.ms-dblock.compact .ms-dblock-cover { width: 130px; }
.ms-dblock-cover img { width: 100%; height: 100%; object-fit: cover; }
.ms-dblock-info { min-width: 0; display: flex; flex-direction: column; gap: 6px; align-items: flex-start; }
.ms-dblock-info b { font-size: 18px; }
.ms-dpills { display: flex; gap: 6px; flex-wrap: wrap; }
.ms-dpill { font-size: 12px; font-weight: 700; padding: 3px 8px; border-radius: 6px; border: 1px solid; }
.ms-dpill.off { color: #8fd0ff; border-color: rgba(79,179,255,.5); background: rgba(79,179,255,.1); }
.ms-dpill.key { color: #7ee7a8; border-color: rgba(61,220,132,.45); background: rgba(61,220,132,.08); }
.ms-dpill.low { color: #6ff0a0; border-color: rgba(61,220,132,.6); background: rgba(61,220,132,.14); font-size: 14px; }
.ms-dmuted { font-size: 11px; opacity: .6; }
.ms-dchart { padding: 10px 12px; border-radius: 12px; background: rgba(0,0,0,.22); border: 1px solid rgba(255,255,255,.10); }
.ms-dchart-t { font-size: 14px; font-weight: 700; margin-bottom: 4px; }
.ms-pc svg { width: 100%; height: auto; display: block; touch-action: none; user-select: none; }
.ms-dblock.compact .ms-pc svg { height: auto; max-height: 150px; }
.ms-pc-leg { display: flex; gap: 14px; justify-content: flex-end; font-size: 11px; opacity: .8; flex-wrap: wrap; }
.ms-pc-leg i { display: inline-block; width: 9px; height: 9px; border-radius: 50%; margin-right: 5px; }
.ms-pc-empty { padding: 26px 0; text-align: center; font-size: 12px; opacity: .6; }

/* v0.17.30: filtros do painel lateral com o visual do botão "Filtrar / Ordenar" (neutro, sem borda roxa) */
.ms-sidecard .ms-tools { padding: 0; background: transparent; gap: 8px; }
.ms-sidecard .ms-tools .ms-idd-head, .ms-sidecard .ms-tools .ms-own.ms-glow {
  width: 100% !important; height: 44px !important; min-height: 44px !important; box-sizing: border-box !important; border-radius: 10px !important;
  background: rgba(255,255,255,.04) !important; border: 1px solid rgba(255,255,255,.16) !important; box-shadow: none !important;
  color: #e8edf5 !important; font-weight: 600 !important; }
.ms-sidecard .ms-tools .ms-own.ms-glow.ms-on { background: rgba(255,255,255,.10) !important; border-color: rgba(255,255,255,.32) !important; }
.ms-sidecard .ms-tools .ms-idd-head.gpfocus, .ms-sidecard .ms-tools .ms-own.ms-glow.gpfocus,
.ms-sidecard .ms-tools .ms-idd-item.gpfocus { box-shadow: 0 0 0 2px #5fd0ff, 0 0 14px rgba(95,208,255,.55) !important; }
.ms-sidecard .ms-tools .ms-idd-list { background: rgba(22,26,38,.96); border: 1px solid rgba(255,255,255,.16); border-radius: 10px; }
.ms-sidecard .ms-tools .ms-idd-item { border-radius: 8px; }
.ms-dstatus { display: flex; flex-direction: column; gap: 4px; font-size: 12px; line-height: 1.35; }
.ms-dstatus .ok, .ms-dtest.ok { color: #6fe8a0; }
.ms-dstatus .warn, .ms-dtest.warn { color: #f1c27a; }
.ms-dtest { font-size: 13px; padding: 2px 6px; }

/* v0.17.31: widget Meu Sonho dimensionado para 4x3 (cabe sem cortar), tocável e com o gráfico do jogo selecionado */
.ms-dw { display: flex; gap: 12px; height: 100%; box-sizing: border-box; padding: 10px !important; }
.ms-dw * { box-sizing: border-box; }
.ms-dw-col { flex: 1 1 0; min-width: 0; min-height: 0; display: flex; flex-direction: column; gap: 8px; }
.ms-dw-head { display: flex; gap: 10px; align-items: center; flex: none; }
.ms-dw-head > div { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.ms-dw-head b { font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ms-dw-ico { width: 34px; height: 34px; flex: none; border-radius: 10px; display: flex; align-items: center; justify-content: center; background: rgba(79,179,255,.14); color: #6fd0ff; }
.ms-dw-tag { font-size: 11px; color: #8fd0ff; padding: 1px 8px; border-radius: 6px; background: rgba(79,179,255,.12); align-self: flex-start; }
.ms-dw-list { display: flex; flex-direction: column; gap: 6px; flex: 1 1 0; min-height: 0; overflow: hidden; }
.ms-dw-row { display: flex; align-items: center; gap: 10px; flex: 1 1 0; min-height: 0; max-height: 64px; padding: 5px 8px; border-radius: 10px; cursor: pointer;
  background: rgba(255,255,255,.04); border: 1px solid rgba(255,255,255,.12); }
.ms-dw-row.ms-on { border-color: #5fd0ff; background: rgba(95,208,255,.09); }
.ms-dw-row.gpfocus, .ms-dw-row.gpfocuswithin { border-color: #5fd0ff; box-shadow: 0 0 0 2px #5fd0ff, 0 0 12px rgba(95,208,255,.5); }
.ms-dw-cov { position: relative; flex: none; width: 88px; height: 41px; border-radius: 6px; overflow: hidden; background: #14181f; }
.ms-dw-cov img { width: 100%; height: 100%; object-fit: cover; display: block; }
.ms-dw-cov .ms-ph { font-size: 9px; padding: 2px; text-align: center; line-height: 1.1; overflow: hidden; }
.ms-dw-txt { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 2px; }
.ms-dw-txt b { font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ms-dw-prices { display: flex; align-items: flex-end; gap: 6px; font-size: 13px; font-weight: 700; white-space: nowrap; }
.ms-dw-prices span { display: flex; flex-direction: column; line-height: 1.15; }
.ms-dw-prices small { font-size: 10px; font-weight: 500; opacity: .6; }
.ms-dw-prices .key { color: #4ade80; }
.ms-dw-prices i { font-style: normal; font-size: 10px; opacity: .5; padding-bottom: 2px; }
.ms-dw-prices em { font-style: normal; font-size: 10px; margin-left: auto; padding: 1px 5px; border-radius: 4px; background: rgba(74,222,128,.18); color: #4ade80; }
.ms-dw-btn.ms-own { flex: none; width: 100% !important; height: 36px !important; min-height: 36px !important; margin: 0 !important; padding: 0 12px !important; font-size: 13px !important;
  display: flex !important; align-items: center !important; justify-content: center !important; }
.ms-dw-detail .ms-dblock.compact { flex: 1 1 0; min-height: 0; gap: 6px; }
.ms-dw .ms-dblock-head { flex: none; gap: 10px; }
.ms-dw .ms-dblock.compact .ms-dblock-cover { width: 104px; }
.ms-dw .ms-dblock-info { gap: 4px; min-width: 0; }
.ms-dw .ms-dblock-info b { font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
.ms-dw .ms-dpill { font-size: 11px; padding: 2px 6px; }
.ms-dw .ms-dpill.low { font-size: 12px; }
.ms-dpill.cut { color: #6ff0a0; border-color: rgba(61,220,132,.45); background: rgba(61,220,132,.08); }
.ms-dw .ms-dchart { flex: 1 1 0; min-height: 0; padding: 6px 10px; display: flex; flex-direction: column; overflow: hidden; }
.ms-dw .ms-dchart-t { font-size: 12px; margin-bottom: 2px; flex: none; }
.ms-dw .ms-pc { flex: 1 1 0; min-height: 0; display: flex; flex-direction: column; }
.ms-dw .ms-pc svg { flex: 1 1 0; min-height: 0; width: 100%; height: 100%; }
.ms-dw .ms-pc-leg { flex: none; font-size: 10px; }
.ms-dw .ms-dmuted { flex: none; font-size: 10px; }

/* v0.17.31: grade e card do Meu Sonho com nomes próprios (antes reaproveitavam ms-dgrid e ms-dcard, do Painel e da Sala de decisão) */
.ms-dmgrid { }
.ms-dmcard { padding: 0; }

/* v0.17.31 (2): cards alinhados com o nome da loja em destaque, destaque do jogo no painel e preços do widget em colunas */
.ms-dcutrib { position: absolute; top: 8px; left: 8px; z-index: 3; font-size: 11px; font-weight: 800; padding: 2px 7px; border-radius: 5px; background: #23a55a; color: #fff; }
.ms-dfeat-name { font-size: 14px; font-weight: 700; line-height: 1.2; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.ms-dfeat-price { font-size: 30px; font-weight: 800; line-height: 1.1; color: #4ade80; }
.ms-dfeat-row { display: flex; align-items: center; gap: 8px; min-height: 20px; }
.ms-dfeat-shop { font-size: 13px; font-weight: 800; color: #9fd3ff; }
.ms-dfeat-cut { font-size: 12px; font-weight: 800; padding: 1px 7px; border-radius: 5px; background: #23a55a; color: #fff; }
.ms-dw-row { max-height: 62px; }

/* v0.17.33: preço único (melhor da região) com nome da loja, alternador 6m/1 ano e alertas */
.ms-dprice { position: absolute; left: 6px; right: 6px; bottom: 6px; z-index: 3; display: flex; flex-direction: column; gap: 2px; padding: 6px 8px; border-radius: 8px;
  background: rgba(14,16,24,.92); border: 1px solid rgba(255,255,255,.1); }
.ms-dshop { font-size: 12px; font-weight: 800; letter-spacing: .2px; color: #9fd3ff; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ms-dprow { display: flex; align-items: baseline; justify-content: space-between; gap: 6px; min-width: 0; }
.ms-dprow s { font-size: 11px; opacity: .55; white-space: nowrap; }
.ms-dprow b { font-size: 15px; color: #4ade80; white-space: nowrap; margin-left: auto; }
.ms-dpromo { font-size: 12px; font-weight: 700; color: #fbbf24; margin-top: 8px; }
.ms-dw-prices { display: grid; grid-template-columns: auto auto minmax(0, 1fr) auto; gap: 8px; align-items: baseline; white-space: nowrap; }
.ms-dw-prices .shop { font-size: 12px; font-weight: 800; color: #9fd3ff; max-width: 120px; overflow: hidden; text-overflow: ellipsis; }
.ms-dw-prices .best { font-size: 14px; font-weight: 800; color: #4ade80; }
.ms-dw-prices s { font-size: 11px; opacity: .55; overflow: hidden; text-overflow: ellipsis; }
.ms-dw-prices em { justify-self: end; margin-left: 0; }
.ms-dw-prices em:empty { display: none; }
.ms-dchart-h { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex: none; }
.ms-drange { display: flex; gap: 6px; }
.ms-drange .ms-own { height: 28px !important; min-height: 28px !important; min-width: 0 !important; width: auto !important; padding: 0 12px !important; font-size: 12px !important; margin: 0 !important; }
.ms-dtarget { align-items: center; gap: 10px; }
.ms-dtarget-f { flex: 1; min-width: 0; }
`;

const CSS_QAM = `
/* v0.17.42: menu rápido em grade de 2 colunas (como a tela inicial de um celular) */
.ms-qam .ms-qgrid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); grid-auto-flow: dense; gap: 8px; width: 100%; }
.ms-qam .ms-qcell { min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.ms-qam .ms-qw { width: 100%; min-width: 0; box-sizing: border-box; }
.ms-qam .ms-qw.fix { overflow: hidden; }
.ms-qam .ms-qw.fix > * { height: 100%; box-sizing: border-box; }
.ms-qam .ms-qw.auto { flex: 1 1 auto; display: flex; flex-direction: column; }
.ms-qam .ms-qw.auto > * { flex: 1 1 auto; box-sizing: border-box; }
.ms-qam .ms-qinert { pointer-events: none; opacity: .65; }
.ms-qam .ms-qlist { display: flex; flex-direction: column; gap: 6px; }
.ms-qam .ms-qe { display: flex; align-items: center; gap: 4px; }
.ms-qam .ms-qe-name { font-size: 10px; font-weight: 800; letter-spacing: .8px; text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; opacity: .8; }
.ms-qam .ms-qe .ms-own { flex: 1 1 0 !important; width: auto !important; min-width: 0 !important; height: 28px !important; min-height: 28px !important; margin: 0 !important; padding: 0 !important; font-size: 12px !important; }
/* versão mini: texto compacto e que quebra linha em vez de ser cortado */
.ms-qam .ms-qw .ms-panel { padding: 8px 10px !important; }
.ms-qam .ms-mini small { font-size: 11px; }
.ms-qam .ms-mini b { display: block; font-size: 16px; line-height: 1.2; white-space: normal; overflow: visible; text-overflow: clip; word-break: break-word; }
.ms-qam .ms-now { gap: 8px; }
.ms-qam .ms-now .ms-ico { font-size: 22px; }
.ms-qam .ms-now b { font-size: 14px; white-space: normal; overflow: visible; text-overflow: clip; word-break: break-word; }
.ms-qam .ms-now small { font-size: 11px; }
.ms-qam .ms-goal { gap: 10px; }
.ms-qam .ms-goal h3 { font-size: 15px; }
.ms-qam .ms-goal p { font-size: 12px; margin-bottom: 6px; }
.ms-qam .ms-wstatus { padding: 6px !important; }
.ms-qam .ms-tiles { gap: 6px; }
.ms-qam .ms-tile { padding: 6px 8px; min-width: 0; }
.ms-qam .ms-tile small { font-size: 10px; white-space: normal; line-height: 1.15; }
.ms-qam .ms-tile b { font-size: 18px; }
.ms-qam .ms-tile .ms-ico { font-size: 16px; }
.ms-qam .ms-next-view { height: 96px; }
.ms-qam .ms-next-it { width: 56px; height: 86px; }
.ms-qam .ms-dsp { display: flex; gap: 8px; padding: 8px 10px !important; box-sizing: border-box; overflow: hidden; }
.ms-qam .ms-dsp.col { flex-direction: column; }
.ms-qam .ms-dsp.row { flex-direction: row; align-items: center; }
.ms-qam .ms-dsp-txt { min-width: 0; flex: 1 1 0; display: flex; flex-direction: column; gap: 2px; }
.ms-qam .ms-dsp-title { font-size: 10px; font-weight: 800; letter-spacing: .6px; text-transform: uppercase; opacity: .75; }
.ms-qam .ms-dsp-name { font-size: 12px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ms-qam .ms-dsp-price { display: flex; align-items: baseline; gap: 6px; }
.ms-qam .ms-dsp-price b { font-size: 15px; color: #6fe3a8; }
.ms-qam .ms-dsp-price em { font-style: normal; font-size: 12px; font-weight: 800; color: #ffd24d; }
.ms-qam .ms-spark { flex: 1 1 0; min-height: 0; min-width: 0; width: 100%; max-height: 100%; }
.ms-qam .ms-dsp.row .ms-spark { flex: 0 0 42%; height: 100%; }
.ms-qam .ms-spark-empty { opacity: .5; text-align: center; }
`;

export const CSS_ALL = CSS + CSS_DASH + CSS_CARDS + CSS_SEL + CSS_WIN + CSS_GLASS + CSS_FOCUS + CSS_GAMER + CSS_V011 + CSS_COVER + CSS_VIDEO + CSS_TABS + CSS_FIX + CSS_EGG + CSS_INSIGHT + CSS_V016 + CSS_V01711 + CSS_BATCH + CSS_SHELF_LOOK + CSS_DREAM + CSS_QAM;