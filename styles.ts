export const CSS = `
.ms-scroll { height: calc(100vh - 175px); overflow-y: auto; padding: 4px 16px 24px; }
.ms-toolbar { display: flex; align-items: center; gap: 10px; padding: 6px 10px 10px; }
.ms-toolbar .ms-count { margin-right: auto; opacity: .75; font-size: 14px; }
.ms-grid { display: flex; flex-wrap: wrap; justify-content: flex-start; }
.ms-cell { width: 170px; height: 245px; padding: 10px; box-sizing: border-box;
  content-visibility: auto; contain-intrinsic-size: 170px 245px; }
.ms-card { position: relative; width: 150px; height: 225px; border-radius: 6px;
  transition: transform 120ms ease; outline: 3px solid transparent; }
.ms-card.gpfocus, .ms-card:focus { transform: scale(1.06); outline-color: #fff; z-index: 2; }
.ms-cover { position: relative; width: 100%; height: 100%; border-radius: 6px; overflow: hidden;
  box-shadow: 0 4px 10px rgba(0,0,0,.45); }
.ms-cover img { width: 100%; height: 100%; object-fit: cover; display: block; }
.ms-ph { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
  padding: 14px 10px 44px; text-align: center; font-weight: 700; font-size: 15px; word-break: break-word; }
.ms-badge, .ms-status { position: absolute; top: 6px; padding: 1px 6px; border-radius: 3px;
  font-size: 10px; font-weight: 700; color: #fff; text-transform: uppercase; max-width: 70px;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ms-badge { left: 6px; }
.ms-status { right: 6px; }
.ms-info { position: absolute; left: 0; right: 0; bottom: 0; padding: 18px 8px 6px;
  background: linear-gradient(transparent, rgba(0,0,0,.85)); display: flex; flex-direction: column; }
.ms-title { font-size: 12px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ms-hours { font-size: 11px; opacity: .8; }
.ms-empty { padding: 40px; text-align: center; opacity: .7; }
.ms-stats { display: flex; width: 100%; gap: 6px; flex-wrap: wrap; }
.ms-stat { flex: 1 1 28%; min-width: 70px; background: rgba(255,255,255,.07); border-radius: 4px;
  padding: 6px 8px; text-align: center; }
.ms-stat b { display: block; font-size: 18px; }
.ms-stat span { font-size: 11px; opacity: .75; }
.ms-now { width: 100%; font-size: 13px; }
.ms-now b { display: block; font-size: 15px; }
@media (prefers-reduced-motion: reduce) { .ms-card { transition: none; } }
`;

export const CSS_DASH = `
.ms-dash { display: flex; flex-direction: column; gap: 10px; width: 100%; box-sizing: border-box; }
.ms-panel { background: #181a21; border: 1px solid #2a2c38; border-radius: 16px; padding: 14px; }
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
.ms-tiles { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.ms-tile { background: #181a21; border: 1px solid #2a2c38; border-radius: 14px; padding: 10px 12px;
  display: flex; justify-content: space-between; align-items: center; outline: 3px solid transparent;
  transition: transform 120ms ease; }
.ms-tile.gpfocus, .ms-tile:focus { transform: scale(1.03); outline-color: #fff; }
.ms-tile small { display: flex; align-items: center; gap: 6px; opacity: .8; font-size: 12px; }
.ms-tile small i { width: 8px; height: 8px; border-radius: 50%; display: inline-block; }
.ms-tile b { display: block; font-size: 24px; }
.ms-tile .ms-ico { font-size: 22px; }
.ms-dash.compact .ms-goal h3 { font-size: 15px; }
.ms-dash.compact .ms-panel { padding: 10px; border-radius: 12px; }
.ms-dash.compact .ms-tile b { font-size: 18px; }
.ms-btnrow { display: flex; gap: 6px; width: 100%; }
.ms-detail { background: #181a21; border: 1px solid #2a2c38; border-radius: 14px; padding: 10px;
  width: 100%; box-sizing: border-box; display: flex; flex-direction: column; gap: 8px; }
.ms-detail-head { display: flex; gap: 10px; }
.ms-detail-head img { width: 72px; height: 108px; object-fit: cover; border-radius: 6px; flex: none; }
.ms-detail-info { display: flex; flex-direction: column; gap: 2px; min-width: 0; font-size: 12px; }
.ms-detail-info b { font-size: 15px; }
.ms-detail-info span { opacity: .75; }
.ms-bar { height: 6px; background: #2a2c38; border-radius: 3px; overflow: hidden; }
.ms-bar i { display: block; height: 100%; width: 100%; background: #7c5cff;
  transform-origin: left center; }
.ms-crow { display: flex; align-items: center; gap: 12px; padding: 10px 14px; margin: 0 6px 8px;
  background: #181a21; border: 1px solid #2a2c38; border-radius: 12px; }
.ms-crow .ms-ctext { flex: 1; min-width: 0; }
.ms-crow .ms-ctext b { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ms-crow .ms-ctext span { opacity: .7; font-size: 13px; }
.ms-hint { padding: 6px 14px 12px; opacity: .7; font-size: 13px; }
.ms-res { opacity: .6; font-size: 12px; }
`;

export const CSS_CARDS = `
.ms-dcard { display: flex; gap: 12px; margin: 0 6px 10px; padding: 10px; background: #181a21;
  border: 1px solid #2a2c38; border-radius: 14px; outline: 3px solid transparent; }
.ms-dcard.gpfocuswithin { outline-color: rgba(255,255,255,.35); }
.ms-dcover { width: 84px; height: 126px; object-fit: cover; border-radius: 6px; flex: none; }
.ms-dbody { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
.ms-dname { font-size: 16px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ms-dreason { font-size: 12px; opacity: .72; }
.ms-dbody .ms-btnrow { margin-top: auto; padding-top: 6px; }
.ms-rrow { display: flex; align-items: center; gap: 12px; margin: 0 6px 8px; padding: 10px 14px;
  background: #181a21; border: 1px solid #2a2c38; border-radius: 12px; outline: 3px solid transparent;
  content-visibility: auto; contain-intrinsic-size: auto 56px; }
.ms-rrow.gpfocus, .ms-rrow:focus { outline-color: #fff; }
.ms-rpos { width: 28px; text-align: center; font-weight: 700; opacity: .7; }
.ms-rmain { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
.ms-rmain b { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 14px; }
.ms-rtext { font-size: 12px; opacity: .8; white-space: nowrap; }
`;
