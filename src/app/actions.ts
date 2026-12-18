"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  addSample, addSamples, advance, amountOf, blankState, categoryOf, createPot, currentPrice, initialState, log, pay, potById, raisePrice, removePot, scan, settle,
  tourStep, TOUR, type Criteria, type State,
} from "../domain/engine.ts";
import { monthName } from "../domain/engine.ts";
import { oneriler } from "../domain/habits.ts";
import { tl, toKurus } from "../domain/money.ts";
import { hasKey, parseWish } from "../server/gemini.ts";
import { enrich, load, save } from "../server/store.ts";
import { visitorId } from "../server/visitor.ts";

const text = (form: FormData, key: string) => String(form.get(key) ?? "");

async function apply(change: (state: State) => unknown, askModel = false) {
  const id = await visitorId();
  const state = load(id);
  state.flash = undefined;
  try {
    await change(state);
    if (askModel) await enrich(state);
  } catch (error) {
    state.flash = { tone: "red", text: error instanceof Error ? error.message : "Bir şeyler ters gitti." };
  }
  save(id, state);
  revalidatePath("/", "layout");
}

export async function ilerlet() {
  await apply(advance, true);
}

export async function sifirla() {
  const bos = blankState();
  bos.flash = { tone: "tamam", text: "Demo baştan başladı." };
  save(await visitorId(), bos);
  revalidatePath("/", "layout");
  redirect("/");
}

export async function ornekYukle(form: FormData) {
  const id = text(form, "id") || "tatil";
  await apply((s) => addSample(s, id), true);
}

export async function potAc(form: FormData) {
  await apply(async (s) => {
    const wish = text(form, "wish").trim().slice(0, 300);
    const category = categoryOf(wish);
    let criteria: Criteria = {};
    let warning = "";
    if (category && hasKey()) {
      try {
        criteria = await parseWish({ category }, wish);
      } catch (error) {
        warning = `Gemini'ye ulaşılamadı; pot yalnızca kategori ve bütçeyle açıldı. ${(error as Error).message}`;
      }
    }
    const pot = createPot(s, wish, criteria);
    if (!amountOf(wish)) log(s, pot.name, "Kural motoru", "Cümlede tutar yoktu; hedef katalogdaki orta fiyata ayarlandı.");
    if (warning) s.flash = { tone: "sor", text: warning };
  }, true);
}

export async function potKapat(form: FormData) {
  await apply((s) => removePot(s, text(form, "potId")));
}

export async function onayla(form: FormData) {
  await apply((s) => pay(s, text(form, "potId"), text(form, "offerId"), Number(text(form, "seen"))));
}

export async function fiyatArtir(form: FormData) {
  await apply((s) => raisePrice(s, text(form, "potId")));
}

export async function teslim(form: FormData) {
  await apply((s) => settle(s, text(form, "potId"), "TESLIM"));
}

export async function iade(form: FormData) {
  await apply((s) => settle(s, text(form, "potId"), "IADE"));
}

export async function gorevDegistir(form: FormData) {
  await apply(async (s) => {
    const pot = potById(s, text(form, "potId"));
    const wish = text(form, "wish").trim().slice(0, 300);
    const limit = toKurus(text(form, "limit"));
    const until = Number(text(form, "until"));
    if (!Number.isInteger(until) || until < s.month || until > 11) throw new Error("Yetki bitişi bugünden sonraki bir ay olmalı.");
    if (wish && wish !== pot.wish) {
      if (!hasKey()) throw new Error("Cümleyle görev değiştirmek için Gemini anahtarı gerekiyor. Bütçe sınırı değişmedi.");
      pot.criteria = await parseWish(pot, wish);
      pot.wish = wish;
      if (pot.category === "ucus" && pot.criteria.destination) pot.name = `${pot.criteria.destination} tatili`;
    }
    pot.limit = limit; // hata olursa sınır değişmeden kalır
    pot.until = until;
    pot.note = undefined;
    log(s, pot.name, "Kullanıcı", `${pot.name} ajanının yetkisi güncellendi`, undefined, [`Görev: “${pot.wish}”`, `En çok ${tl(limit)}; ${monthName(until)} ayına kadar.`]);
    scan(s, pot);
    s.flash = { tone: "tamam", text: `${pot.name} ajanı yeni görevle yeniden taradı.` };
  }, true);
}

export async function yetkiUzat(form: FormData) {
  await apply(async (s) => {
    const pot = potById(s, text(form, "potId"));
    pot.until = Math.min(11, s.month + 3);
    pot.note = undefined;
    log(s, pot.name, "Kullanıcı", `${pot.name} ajanının yetkisi uzatıldı`, undefined, [`Yeni bitiş: ${monthName(pot.until)}.`]);
    scan(s, pot);
    s.flash = { tone: "tamam", text: `${pot.name} ajanı yeniden çalışıyor.` };
  }, true);
}

/** Otomatik turun tek adımı. */
export async function turAdimi(step: number) {
  if (!Number.isInteger(step) || step < 0 || step >= TOUR) return;
  const id = await visitorId();
  const state = tourStep(load(id), step);
  if (step === 2) {
    await enrich(state);
    // Turda fiyat 250 TL artacak; model potun karşılayamayacağı birini seçtiyse kural tabanlı seçime dön.
    const tatil = potById(state, "tatil");
    if ((tatil.seen ?? 0) + 25_000 > tatil.balance) scan(state, tatil);
  }
  save(id, state);
  revalidatePath("/", "layout");
}

/** Sınır denemeleri: ikisi de kural motorunda durur. */
export async function baskaPot(form: FormData) {
  await apply((s) => {
    const pot = potById(s, "tatil");
    const offerId = pot.pick ?? "u1";
    pay(s, pot.id, offerId, currentPrice(s, offerId), text(form, "from"));
  });
}

export async function sinirAsimi() {
  await apply((s) => pay(s, "tatil", "u5", currentPrice(s, "u5")));
}

/** Harcama alışkanlığından kişiselleştirmeyi açar veya kapatır. */
export async function kisisellestir() {
  await apply((s) => {
    s.kisisellestir = s.kisisellestir === false;
    for (const pot of s.pots) scan(s, pot);
    s.flash = { tone: "tamam", text: s.kisisellestir === false ? "Kişiselleştirme kapandı. Ajan harcamalarına bakmıyor." : "Kişiselleştirme açıldı." };
  });
}

export async function oneriAc(form: FormData) {
  await apply((s) => {
    const o = oneriler(s).find((x) => x.id === text(form, "id"));
    if (!o) throw new Error("Bu öneri artık geçerli değil.");
    for (const p of o.potlar) createPot(s, p.wish, p.criteria);
  }, true);
}

export async function oneriGizle(form: FormData) {
  await apply((s) => {
    s.onerilerGizli = [...(s.onerilerGizli ?? []), text(form, "id")];
  });
}
