import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { initialState, log, type State } from "../domain/engine.ts";
import { advise, hasKey } from "./gemini.ts";

// Her ziyaretçinin kendi demo durumu vardır; küçük bir JSON dosyasında tutulur.
const DIR = "data/ziyaretci";
export const validId = (id: string | undefined): id is string => /^[0-9a-f-]{36}$/.test(id ?? "");

export function load(id: string | undefined): State {
  const file = `${DIR}/${id}.json`;
  if (!validId(id) || !existsSync(file)) return initialState();
  return JSON.parse(readFileSync(file, "utf-8")) as State;
}

export function save(id: string, state: State) {
  if (!validId(id)) throw new Error("Geçersiz oturum.");
  mkdirSync(DIR, { recursive: true });
  writeFileSync(`${DIR}/${id}.json`, JSON.stringify(state));
}

/**
 * Model yalnızca pot alıma yettiğinde ve gerekçe eskidiğinde çağrılır.
 * Böylece ücretsiz kota boşa harcanmaz.
 */
export async function enrich(state: State) {
  const ready = state.pots.filter((p) => !p.payment && p.pick && p.balance >= (p.seen ?? Infinity));
  for (const pot of ready) {
    if (pot.note && pot.note.offerId === pot.pick && pot.note.price === pot.seen) continue;
    if (!hasKey()) continue;
    try {
      await advise(state, pot);
      log(state, pot.name, "Ajan", `Gemini gerekçesi: ${pot.note?.text ?? "yanıt kullanılamadı"}`);
    } catch (error) {
      log(state, pot.name, "Ajan", `Model kullanılamadı, kural tabanlı seçimle devam: ${(error as Error).message}`);
      return;
    }
  }
}
