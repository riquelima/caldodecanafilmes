/** Feedback tátil discreto (vibração curta). Silencioso onde não há suporte. */
export function vibrar(padrao: number | number[] = 8) {
  try {
    navigator.vibrate?.(padrao);
  } catch {
    /* sem suporte */
  }
}
