"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  addSample, advance, aileKatki as aileKatkisi, aylikKarar as aylikKarari, blankState, butceOku, categoryOf, createPot, currentPrice, gecikme, log, pay, potById, raisePrice, removePot, scan, settle,
  taslakCikar, tourStep, TOUR, urunSec as urunSecimi, type Criteria, type State,
} from "../domain/engine.ts";
import { monthName } from "../domain/engine.ts";
import { evlilikPlani, oneriler } from "../domain/habits.ts";
import { tl, toKurus } from "../domain/money.ts";
import { hasKey, parseWish } from "../server/gemini.ts";
import { enrich } from "../server/enrich.ts";
import { currentState, saveState } from "../server/visitor.ts";
import { ADIMLAR } from "./gezinti.ts";

const text = (form: FormData, key: string) => String(form.get(key) ?? "");

/** askModel: true ise bütün hazır potlar, pot kimliği verilirse yalnızca o pot için gerekçe yazdırılır. */
async function apply(change: (state: State) => unknown, askModel: boolean | string = false) {
  const state = await currentState();
  state.flash = undefined;
  state.taslak = undefined;
  try {
    await change(state);
    if (askModel) await enrich(state, typeof askModel === "string" ? askModel : undefined);
  } catch (error) {
    state.flash = { tone: "red", text: error instanceof Error ? error.message : "Bir şeyler ters gitti." };
  }
  await saveState(state);
  revalidatePath("/", "layout");
}

export async function ilerlet() {
  await apply(advance, true);
}

export async function sifirla() {
  const bos = blankState();
  bos.flash = { tone: "tamam", text: "Demo baştan başladı." };
  await saveState(bos);
  revalidatePath("/", "layout");
  redirect("/");
}

export async function ornekYukle(form: FormData) {
  const id = text(form, "id") || "tatil";
  await apply((s) => addSample(s, id));
}

export async function potAc(form: FormData) {
  await apply(async (s) => {
    const wish = text(form, "wish").trim().slice(0, 300);
    const category = categoryOf(wish);
    const yazilan = text(form, "butce").trim();
    const { tutar: butce, hata } = yazilan ? butceOku(yazilan, true) : butceOku(wish);
    // Ürün katalogda yoksa veya bütçe söylenmediyse pot açılmaz; ekranda sorulur.
    if (!category || !butce) {
      s.taslak = { ...taslakCikar(s, wish), uyari: hata };
      return;
    }
    let criteria: Criteria = {};
    let warning = "";
    if (hasKey()) {
      try {
        criteria = await parseWish({ category }, wish);
      } catch (error) {
        warning = `Gemini'ye ulaşılamadı; pot yalnızca ürün ve bütçeyle açıldı. ${(error as Error).message}`;
      }
    }
    createPot(s, wish, criteria, butce);
    if (warning) s.flash = { tone: "sor", text: warning };
  });
}

export async function potKapat(form: FormData) {
  await apply((s) => removePot(s, text(form, "potId")));
  redirect("/");
}

/** Kalan seçeneklerden birini kullanıcı seçer; boş gelirse seçim ajana döner. */
export async function urunSec(form: FormData) {
  await apply((s) => urunSecimi(s, text(form, "potId"), text(form, "offerId") || undefined), text(form, "potId"));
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
      pot.secim = undefined;
      if (pot.category === "ucus" && pot.criteria.destination) pot.name = `${pot.criteria.destination} tatili`;
    }
    if (limit < 10_000 || limit > 20_000_000) throw new Error("Sınır 100 TL ile 200.000 TL arasında olmalı.");
    pot.limit = limit; // hata olursa sınır değişmeden kalır
    if (pot.custom) pot.target = limit; // kullanıcının açtığı potta hedef, yazdığı bütçedir
    pot.until = until;
    pot.note = undefined;
    pot.pick = undefined; // görev değişti, ajan baştan seçer
    pot.degisim = undefined;
    log(s, pot.name, "Kullanıcı", `${pot.name} ajanının yetkisi güncellendi`, undefined, [`Görev: “${pot.wish}”`, `En çok ${tl(limit)}; ${monthName(until)} ayına kadar.`]);
    scan(s, pot);
    s.flash = { tone: "tamam", text: `${pot.name} ajanı yeni görevle yeniden taradı.` };
  }, text(form, "potId"));
}

export async function yetkiUzat(form: FormData) {
  await apply(async (s) => {
    const pot = potById(s, text(form, "potId"));
    pot.until = Math.min(11, s.month + 3);
    pot.note = undefined;
    log(s, pot.name, "Kullanıcı", `${pot.name} ajanının yetkisi uzatıldı`, undefined, [`Yeni bitiş: ${monthName(pot.until)}.`]);
    scan(s, pot);
    s.flash = { tone: "tamam", text: `${pot.name} ajanı yeniden çalışıyor.` };
  }, text(form, "potId"));
}

/** Rehberli gezintinin tek adımı. Adım adreste durur; sayfa yenilense de gezinti kaldığı yerden sürer. */
export async function turAdimi(form: FormData) {
  const step = Number(text(form, "adim"));
  if (!Number.isInteger(step) || step < 0 || step >= TOUR) return;
  const state = tourStep(await currentState(), step);
  state.taslak = undefined;
  if (step === 3) {
    await enrich(state);
    // Gezintide fiyat 250 TL artacak; model potun karşılayamayacağı birini seçtiyse kural tabanlı seçime dön.
    const tatil = potById(state, "tatil");
    if ((tatil.seen ?? 0) + 25_000 > tatil.balance) scan(state, tatil);
  }
  await saveState(state);
  revalidatePath("/", "layout");
  redirect(ADIMLAR[step].url);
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
    if (!o?.pot) throw new Error("Bu öneri artık geçerli değil.");
    // Hazırlık listesinde aylık tutar düğmenin yanında yazar; orada "Pot aç" onu da onaylar.
    const plan = evlilikPlani(s).find((x) => x.id === o.id);
    createPot(s, o.pot.wish, o.pot.criteria, undefined, plan?.hedefAy, Boolean(plan));
  });
}

/** Yaşam olayı sorusuna "evet". Yalnızca önerileri değiştirir; pot açmaz. */
export async function oneriEvet() {
  await apply((s) => {
    s.olay = "evlilik";
    s.flash = { tone: "tamam", text: "Hazırlık listesi açıldı. İstediğini sen açarsın, hiçbiri kendiliğinden açılmaz." };
    log(s, "Tüm potlar", "Kullanıcı", "Evlilik hazırlığı sorusuna evet dedin");
  });
}

/** Düğün ayı: listeden açılacak potların aylık tutarı bu aya yetişecek kadar hesaplanır. Boşsa kaldırılır. */
export async function dugunAyi(form: FormData) {
  await apply((s) => {
    const ay = text(form, "ay") === "" ? undefined : Number(text(form, "ay"));
    if (ay !== undefined && (!Number.isInteger(ay) || ay <= s.month || ay > 11)) throw new Error("Düğün ayı bu aydan sonra olmalı.");
    s.olayAyi = ay;
    s.flash = { tone: "tamam", text: ay === undefined ? "Düğün ayı kaldırıldı." : `Aylık tutarları ${monthName(ay)} ayına yetişecek şekilde hesapladım.` };
  });
}

/** Evet, Hayır ve "İstemiyorum" kararlarını geri alır; açılmış potlara dokunmaz. */
export async function oneriSifirla() {
  await apply((s) => {
    s.onerilerGizli = undefined;
    s.olay = undefined;
    s.olayAyi = undefined;
    s.flash = { tone: "tamam", text: "Öneri kararların sıfırlandı. Açtığın potlar duruyor." };
    log(s, "Tüm potlar", "Kullanıcı", "Öneri kararlarını geri aldın");
  });
}

export async function oneriGizle(form: FormData) {
  await apply((s) => {
    s.onerilerGizli = [...(s.onerilerGizli ?? []), text(form, "id")];
    s.flash = { tone: "tamam", text: "Bunu bir daha önermeyeceğim. Önerilerin altından geri alabilirsin." };
    log(s, "Tüm potlar", "Kullanıcı", "Bir öneriyi istemedin");
  });
}

/** Birikim oranını harcama aralıklarına göre belirler. */
export async function oranDegistir(form: FormData) {
  await apply((s) => {
    const pot = potById(s, text(form, "potId"));
    const oran = (k: string) => {
      const n = Number(text(form, k).replace(",", "."));
      if (!Number.isFinite(n) || n < 0 || n > 50) throw new Error("Oran 0 ile 50 arasında olmalı.");
      return n;
    };
    const monthly = toKurus(text(form, "aylik"));
    if (monthly > 5_000_000) throw new Error("Aylık aktarım en fazla 50.000 TL olabilir.");
    // Önce hepsi okunur; biri hatalıysa hiçbir ayar değişmez.
    const tiers = [
      { upTo: 10_000, percent: oran("p1") },
      { upTo: 50_000, percent: oran("p2") },
      { upTo: null, percent: oran("p3") },
    ];
    pot.mode = text(form, "mode") === "kusurat" ? "kusurat" : "oran";
    pot.monthly = monthly;
    pot.aylikOneri = undefined;
    pot.tiers = tiers;
    log(s, pot.name, "Kullanıcı", `${pot.name} birikim yöntemi güncellendi`, undefined, [pot.mode === "kusurat" ? "Küsurat yukarı yuvarlanır, fark potuna gider." : `0–100 TL %${tiers[0].percent}, 100–500 TL %${tiers[1].percent}, üstü %${tiers[2].percent}.`, `Her ay düzenli aktarım: ${tl(monthly)}.`]);
    s.flash = { tone: "tamam", text: "Birikim yöntemi güncellendi." };
  });
}

/** Önerilen düzenli aktarıma evet veya hayır. Tutar formdan değil, sunucudaki öneriden alınır. */
export async function aylikKarar(form: FormData) {
  await apply((s) => {
    const pot = potById(s, text(form, "potId"));
    const oneri = pot.aylikOneri ?? gecikme(s, pot)?.aylik;
    if (oneri === undefined) throw new Error("Bu öneri artık geçerli değil.");
    aylikKarari(s, pot.id, text(form, "karar") === "evet" ? oneri : 0);
  });
}

export async function aileKatki(form: FormData) {
  await apply((s) => aileKatkisi(s, text(form, "potId"), text(form, "uye"), toKurus(text(form, "tutar"))));
}
