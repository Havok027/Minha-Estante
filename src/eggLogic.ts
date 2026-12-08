// Lógica pura do easter egg (testada direto pelo Node).
export const EGG_TAPS = 5;
export const EGG_GAP_MS = 1500;

export interface Taps {
  n: number;
  at: number;
}

/** Conta toques seguidos; uma pausa longa recomeça. open = completou os 5. */
export function tap(s: Taps, now: number): { next: Taps; open: boolean } {
  const n = now - s.at <= EGG_GAP_MS ? s.n + 1 : 1;
  const open = n >= EGG_TAPS;
  return { next: { n: open ? 0 : n, at: now }, open };
}
