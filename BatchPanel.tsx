import { toaster } from "@decky/api";
import { DialogButton, Focusable } from "@decky/ui";
import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { FaCheckSquare, FaTrashAlt } from "react-icons/fa";
import { BATCH_LABEL, BATCH_STATUSES, allSelected, buildOp } from "./batchLogic";
import type { BatchOp } from "./batchLogic";
import type { Batch } from "./batchPress";
import InlineDropdown from "./dropdown";
import { t, useLang } from "./i18n";
import { applyBatch } from "./store";
import { STATUS_COLORS, statusBtn, statusFg } from "./theme";
import { PLATFORMS } from "./types";
import type { Platform, Status } from "./types";
import { GButton } from "./ui";

const OFF: CSSProperties = {
  width: "100%", color: "#ff9a9a", border: "1px solid rgba(220,70,70,.55)",
  background: "linear-gradient(135deg, rgba(150,40,40,.42), rgba(70,18,18,.30))",
};
const OFF_ARMED: CSSProperties = { ...OFF, color: "#fff", border: "1px solid #ef4444", background: "linear-gradient(135deg, #dc2626, #991b1b)" };
const APPLY: CSSProperties = { width: "100%", fontWeight: 800, border: "1px solid rgba(90,170,255,.45)", background: "linear-gradient(135deg, rgba(42,140,255,.35), rgba(31,111,209,.2))" };
const APPLY_ON: CSSProperties = {
  ...APPLY, border: "1px solid #6cc4ff", background: "linear-gradient(135deg, #38a6ff, #1f6fd1)", boxShadow: "0 0 10px rgba(56,166,255,.45)",
};

/** B cancela a seleção em qualquer ponto da tela (cards, barra do topo e painel). */
export function cancelKeys(b: Batch): Record<string, unknown> {
  return b.active ? { onCancel: b.cancel, onCancelButton: b.cancel, onCancelActionDescription: t("batch_cancel") } : {};
}

/** Barra do topo: contador, Selecionar todos e Desmarcar todos. */
export function BatchBar({ batch, visible }: { batch: Batch; visible: number[] }) {
  useLang();
  const n = batch.sel.length;
  return (
    <Focusable className="ms-bbar" {...({ "flow-children": "horizontal", ...cancelKeys(batch) } as any)}>
      <span className="ms-bbar-t">
        <FaCheckSquare /> {t("batch_bar", { n })}
      </span>
      <GButton on={allSelected(batch.sel, visible)} onClick={batch.all} disabled={!visible.length}>
        {t("batch_all")}
      </GButton>
      <GButton onClick={batch.none} disabled={!n}>
        {t("batch_none")}
      </GButton>
    </Focusable>
  );
}

/** Painel lateral "Ações em lote": estado, plataforma, Tirar da estante, Aplicar e Cancelar. */
export function BatchPanel({ batch }: { batch: Batch }) {
  useLang();
  const n = batch.sel.length;
  const [status, setStatus] = useState<Status | null>(null);
  const [platform, setPlatform] = useState<Platform | "">("");
  const [armed, setArmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const op = buildOp(status, platform || null);

  // a confirmação de "Tirar da estante" vale só para a seleção atual e por alguns segundos
  useEffect(() => setArmed(false), [n]);
  useEffect(() => {
    if (!armed) return;
    const id = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(id);
  }, [armed]);

  const run = async (o: BatchOp, doneKey: string) => {
    if (busy || !n) return;
    setBusy(true);
    try {
      const done = await applyBatch(batch.sel, o);
      toaster.toast({ title: t("batch_title"), body: t(doneKey, { n: done }) });
      batch.cancel();
    } catch (e) {
      console.warn("[Minha Estante] lote", e);
      toaster.toast({ title: t("batch_title"), body: t("batch_fail") });
      setBusy(false);
    }
  };

  const off = () => {
    if (!armed) return setArmed(true); // primeiro toque pede confirmação
    setArmed(false);
    void run({ off_shelf: true }, "batch_off_done");
  };

  const platOptions: { data: Platform | ""; label: string }[] = [
    { data: "", label: t("batch_keep") },
    ...PLATFORMS.map((p) => ({ data: p.id, label: t(`plat_${p.id}`) })),
  ];

  return (
    <Focusable className="ms-bpanel" {...({ "flow-children": "vertical", ...cancelKeys(batch) } as any)}>
      <div className="ms-bpanel-h">
        <FaCheckSquare />
        <b>{t("batch_title").toUpperCase()}</b>
        <span>({t("batch_count", { n })})</span>
      </div>
      <div className="ms-bpanel-sub">{t("batch_state")}</div>
      <Focusable className="ms-bgrid" {...({ "flow-children": "grid" } as any)}>
        {BATCH_STATUSES.map((s) => (
          <DialogButton
            key={s}
            className="ms-own"
            style={statusBtn(STATUS_COLORS[s], status === s, statusFg(s))}
            onClick={() => setStatus(status === s ? null : s)}
          >
            {t(BATCH_LABEL[s])}
          </DialogButton>
        ))}
      </Focusable>
      <InlineDropdown label={t("batch_platform")} options={platOptions} selected={platform} onChange={setPlatform} />
      <div className="ms-bpanel-rule" />
      <GButton icon={<FaTrashAlt />} onClick={off} disabled={!n || busy} style={armed ? OFF_ARMED : OFF} label={t("batch_off")}>
        {armed ? t("batch_off_confirm", { n }) : t("batch_off")}
      </GButton>
      <GButton
        onClick={() => (op ? void run(op, "batch_done") : undefined)}
        disabled={!n || !op || busy}
        style={n && op ? APPLY_ON : APPLY}
        label={op ? t("batch_apply", { n }) : t("batch_pick")}
      >
        {busy ? "…" : t("batch_apply", { n })}
      </GButton>
      {!op ? <div className="ms-side-cap">{t("batch_pick")}</div> : null}
      <GButton onClick={batch.cancel} style={{ width: "100%" }}>
        {t("batch_cancel")}
      </GButton>
    </Focusable>
  );
}
