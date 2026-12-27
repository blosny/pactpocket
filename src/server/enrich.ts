import { log, type State } from "../domain/engine.ts";
import { advise, hasKey } from "./gemini.ts";

/**
 * Model yalnızca pot alıma yettiğinde ve gerekçe eskidiğinde çağrılır.
 * Böylece ücretsiz kota boşa harcanmaz.
 */
export async function enrich(state: State, potId?: string) {
  const ready = state.pots.filter((p) => (!potId || p.id === potId) && !p.payment && !p.secim && p.pick && p.balance >= (p.seen ?? Infinity));
  for (const pot of ready) {
    if (pot.note && pot.note.offerId === pot.pick && pot.note.price === pot.seen) continue;
    if (!hasKey()) continue;
    try {
      await advise(state, pot);
      log(state, pot.name, "Ajan", `${pot.name} ajanı seçimini şöyle açıkladı`, undefined, [pot.note?.text ?? "Yanıt kullanılamadı."]);
    } catch (error) {
      log(state, pot.name, "Ajan", "Yapay zekâ modeline ulaşılamadı; kural tabanlı seçimle devam ediliyor", undefined, [(error as Error).message]);
      return;
    }
  }
}
