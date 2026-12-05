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
