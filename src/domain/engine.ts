import { CATALOG, priceAt, type Category, type Offer } from "./catalog.ts";
import { HASSAS, KATEGORI, tolerans } from "./habits.ts";
import { tl } from "./money.ts";
import { VARSAYILAN_ORANLAR, roundUp, tierSaving, type Tier } from "./savings.ts";

/** Ajanın aradığı ölçütler. Bütçeyi yalnızca kullanıcı belirler. */
export interface Criteria {
  tur?: string;
  destination?: string;
  dateFrom?: string;
  dateTo?: string;
  morningOnly?: boolean;
  refundableOnly?: boolean;
  noiseCancel?: boolean;
  minBattery?: number;
  studentPlan?: boolean;
  baggage?: boolean;
  minStorage?: number;
  electric?: boolean;
  discBrake?: boolean;
}

export interface Note {
  offerId: string;
  price: number;
  text: string;
}

export interface Pot {
  id: string;
  name: string;
  icon: string;
  category: Category;
  target: number;
  balance: number;
  monthly: number;
  percent: number;
  mode?: "oran" | "kusurat"; // birikim yöntemi: aralığa göre oran ya da küsuratı yukarı yuvarla
  tiers?: Tier[]; // harcama aralığına göre birikim oranı
  ortak?: { uye: string; tutar: number; ay: number }[]; // ortak (aile) pota gelen transferler
  wish: string;
  criteria: Criteria;
  limit: number; // ajanın yetki sınırı
  until: number; // yetkinin geçerli olduğu son ay (0 = Ocak 2027)
  pick?: string; // ajanın takip ettiği seçenek
  secim?: string; // kullanıcının listeden kendi seçtiği ürün; uygun kaldıkça ajan değiştirmez
  iadeler?: string[]; // iade edilen ürünler yeniden önerilmez
  note?: Note; // modelin yazdığı gerekçe
  seen?: number; // kullanıcıya gösterilen fiyat
  custom?: boolean; // kullanıcının cümleyle açtığı pot
  scanned: number;
  dropped: Record<string, number>;
  payment?: { offerId: string; amount: number; status: "ODENDI" | "TESLIM"; month?: number };
}

export interface Spend {
  shop: string;
  amount: number;
  saved: number;
  ay?: number;
}

export interface Log {
  month: number;
  pot: string;
  actor: "Ajan" | "Kural motoru" | "Kullanıcı" | "Birikim" | "Ödeme";
  text: string;
  lines?: string[]; // başlığın altında görünen kısa cümleler
  more?: string[]; // "ayrıntı" altında saklanan satırlar
  funnel?: { baktim: number; elendi: number; kaldi: number }; // tarama özeti
  decision?: "IZIN" | "RED" | "YENIDEN_SOR";
}

/** Cümle tek başına yetmediğinde pot açılmaz, kullanıcıya sorulur. Bütçeyi sistem belirlemez. */
export interface Taslak {
  wish: string;
  ad?: string; // yoksa ürün katalogda yok demektir
  enAz?: number;
  enCok?: number;
  oneriler?: number[];
  uyari?: string; // yazılan tutar neden kullanılamadı
}

export interface State {
  month: number;
  pots: Pot[];
  spends: Spend[];
  gecmis?: Spend[]; // tüm aylar; alışkanlık analizi için
  kisisellestir?: boolean; // false ise harcama alışkanlığı aramayı ve pot önerilerini etkilemez
  onerilerGizli?: string[]; // kullanıcının "şimdi değil" dediği öneriler
  olay?: "evlilik"; // kullanıcı "evet" derse; kendiliğinden doldurulmaz
  olayAyi?: number; // düğün ayı (isteğe bağlı); yeni potların aylık tutarı buna göre hesaplanır
  aktarim?: number; // bu ay potlara giden düzenli aktarım
  taslak?: Taslak; // henüz açılmamış pot: bütçe sorusu veya katalogda olmayan ürün
  logs: Log[];
  overrides: Record<string, number>; // demo için elle değiştirilen fiyatlar
  flash?: { tone: "tamam" | "sor" | "red"; text: string };
}

const AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
export const monthName = (month: number) => `${AYLAR[month % 12]} ${2027 + Math.floor(month / 12)}`;

const HARCAMALAR: [string, number][] = [
  ["Market", 124_750], ["Kahve", 18_750], ["Ulaşım kartı", 46_300], ["Yemek siparişi", 38_450],
  ["Kuyumcu", 184_000], ["Fatura", 89_640], ["Sinema", 33_200], ["Market", 97_380],
  ["Giyim", 164_990], ["Kahve", 16_400], ["Yemek siparişi", 41_275], ["Eczane", 27_860],
];

export const offerById = (id: string): Offer => {
  const offer = CATALOG.find((o) => o.id === id);
  if (!offer) throw new Error("Katalogda olmayan bir seçenek.");
  return offer;
};
export const currentPrice = (state: State, id: string) => state.overrides[id] ?? priceAt(offerById(id), state.month);
export const potById = (state: State, id: string): Pot => {
  const pot = state.pots.find((p) => p.id === id);
  if (!pot) throw new Error("Pot bulunamadı.");
  return pot;
};

/** Seçenek ölçütlere uymuyorsa nedenini döndürür. */
export function violation(offer: Offer, price: number, pot: Pot, month = 0): string | null {
  const c = pot.criteria;
  if (offer.category !== pot.category) return "başka kategori";
  if (pot.iadeler?.includes(offer.id)) return "daha önce iade ettin";
  if (price > pot.limit) return "yetki sınırının üstünde";
  if (offer.date && offer.date.slice(0, 7) < `2027-${String(month + 1).padStart(2, "0")}`) return "tarihi geçmiş";
  if (c.destination && offer.destination !== c.destination) return "başka şehir";
  if ((c.dateFrom && offer.date! < c.dateFrom) || (c.dateTo && offer.date! > c.dateTo)) return "tarih dışı";
  if (c.morningOnly && !offer.morning) return "sabah değil";
  if (c.refundableOnly && !offer.refundable) return "iade edilemez";
  if (c.noiseCancel && !offer.noiseCancel) return "gürültü engellemiyor";
  if (c.minBattery && (offer.battery ?? 0) < c.minBattery) return "pil süresi kısa";
  if (c.tur && offer.tur !== c.tur) return "başka tür";
  if (c.studentPlan && !offer.student) return "öğrenci planı değil";
  if (c.baggage && !offer.baggage) return "bagajsız";
  if (c.discBrake && !offer.perks.includes("disk fren")) return "disk freni yok";
  if (c.minStorage && (offer.storage ?? 0) < c.minStorage) return "hafızası küçük";
  if (c.electric !== undefined && offer.electric !== c.electric) return c.electric ? "elektrikli değil" : "elektrikli";
  return null;
}

export function candidates(state: State, pot: Pot): Offer[] {
  return CATALOG.filter((o) => violation(o, currentPrice(state, o.id), pot, state.month) === null).sort(
    (a, b) => currentPrice(state, a.id) - currentPrice(state, b.id),
  );
}

/** Elenen her seçenek ve nedeni. */
export const elenenler = (state: State, pot: Pot) =>
  CATALOG.filter((o) => o.category === pot.category).flatMap((offer) => {
    const neden = violation(offer, currentPrice(state, offer.id), pot, state.month);
    return neden ? [{ offer, neden }] : [];
  });

/** Uyan seçenek yoksa: tek engel tutarsa en ucuz uygun fiyat. */
export function sinirDisiEnUcuz(state: State, pot: Pot): number | undefined {
  const uygun = candidates(state, { ...pot, limit: Infinity });
  return uygun.length ? currentPrice(state, uygun[0].id) : undefined;
}

/** En ucuzun %15 fazlasına kadar olanlar arasında en yüksek puanlıyı seçer; pot yetiyorsa yetenlerden. */
export function bestValue(state: State, pot: Pot): Offer | undefined {
  const all = candidates(state, pot);
  const kendi = all.find((o) => o.id === pot.secim);
  if (kendi) return kendi;
  const affordable = all.filter((o) => currentPrice(state, o.id) <= pot.balance);
  const pool = affordable.length ? affordable : all;
  if (!pool.length) return undefined;
  const ceiling = currentPrice(state, pool[0].id) * tolerans(state);
  return pool.filter((o) => currentPrice(state, o.id) <= ceiling).sort((a, b) => b.rating - a.rating)[0];
}

const puan = (n: number) => n.toFixed(1).replace(".", ",");

/** Modelsiz gerekçe: seçim en ucuz değilse neyin karşılığında fazla ödendiğini söyler. */
export function reason(state: State, pot: Pot): string {
  const pick = offerById(pot.pick!);
  const cheapest = candidates(state, pot)[0];
  if (pot.secim === pick.id) return "Bunu listeden sen seçtin. Ajan fiyatını izliyor.";
  if (!cheapest || cheapest.id === pick.id) return `Uyanların en ucuzu, puanı ${puan(pick.rating)}.`;
  // Ekranda gösterilen fiyatla hesaplanır; satıcı artırdıysa yeni fiyat zaten yeniden sorulur.
  const extra = (pot.seen ?? currentPrice(state, pick.id)) - currentPrice(state, cheapest.id);
  const perks = pick.perks.filter((p) => !cheapest.perks.includes(p) && !p.startsWith("yalnızca"));
  if (extra <= 0) return `Puanı ${puan(pick.rating)}, fiyatı da uygun.`;
  // Fiyat sonradan arttıysa seçim artık en iyisi olmayabilir; ajan bunu savunmaz, söyler.
  if (pick.rating <= cheapest.rating) return `Fiyatı değişti: artık ${cheapest.title} ${tl(extra)} daha ucuz ve puanı ${puan(cheapest.rating)} (bunun ${puan(pick.rating)}). Listeden onu seçebilirsin.`;
  return `En ucuzdan ${tl(extra)} pahalı ama puanı ${puan(pick.rating)} (ucuz olanın ${puan(cheapest.rating)})${perks.length ? `; fazladan: ${perks.join(", ")}` : ""}.`;
}

/** Takip edilen seçeneğin son altı ayı ve bugünü. */
export function history(state: State, offerId: string): { month: number; price: number }[] {
  const offer = offerById(offerId);
  const points = Array.from({ length: 6 }, (_, i) => ({ month: state.month - 6 + i, price: priceAt(offer, state.month - 6 + i) }));
  return [...points, { month: state.month, price: currentPrice(state, offerId) }];
}

export const log = (state: State, pot: string, actor: Log["actor"], text: string, decision?: Log["decision"], lines?: string[], more?: string[], funnel?: Log["funnel"]) => {
  state.logs.unshift({ month: state.month, pot, actor, text, decision, lines, more, funnel });
  state.logs.length = Math.min(state.logs.length, 80);
};

/** Potun ajanı kataloğu tarar, eler ve takip edeceği seçeneği belirler. */
export const expired = (state: State, pot: Pot) => state.month > pot.until;

export function scan(state: State, pot: Pot) {
  if (pot.payment) return;
  if (expired(state, pot)) {
    pot.pick = undefined;
    pot.seen = undefined;
    if (state.month === pot.until + 1) {
      log(state, pot.name, "Ajan", `${pot.name} ajanının yetkisi bitti`, undefined,
        [`Yetki ${monthName(pot.until)} ayına kadar verilmişti.`, "Yenilemezsen ajan arama ve öneri yapmaz, ödeme de yapılamaz."]);
    }
    return;
  }
  const pool = CATALOG.filter((o) => o.category === pot.category);
  const before = pot.pick && pot.seen !== undefined ? { id: pot.pick, price: pot.seen } : undefined;
  pot.scanned = pool.length;
  pot.dropped = {};
  for (const o of pool) {
    const why = violation(o, currentPrice(state, o.id), pot, state.month);
    if (why) pot.dropped[why] = (pot.dropped[why] ?? 0) + 1;
  }
  const best = bestValue(state, pot);
  pot.pick = best?.id;
  pot.seen = best && currentPrice(state, best.id);
  const dropped = Object.entries(pot.dropped);
  const eleme = dropped.reduce((t, [, n]) => t + n, 0);
  const more = eleme ? [`Elenenler: ${dropped.map(([why, n]) => `${n} tanesi ${why}`).join(", ")}.`] : undefined;
  if (!best) {
    return log(state, pot.name, "Ajan", `${pot.name} ajanı ${pool.length} seçeneğe baktı, isteğine uyan bulamadı`, undefined,
      ["Fiyatları izlemeye devam ediyor."], more, { baktim: pool.length, elendi: eleme, kaldi: 0 });
  }
  const missing = pot.seen! - pot.balance;
  log(state, pot.name, "Ajan", `${pot.name} ajanı ${pool.length} seçeneğe baktı, ${pool.length - eleme} tanesi isteğine uydu`, undefined,
    [`En iyisi: ${best.title}, ${tl(pot.seen!)}.`, missing > 0 ? `${tl(missing)} daha birikince onayına sunacak.` : "Pot yetiyor; senin onayını bekliyor."], more,
    { baktim: pool.length, elendi: eleme, kaldi: pool.length - eleme });
  if (before && before.id === best.id && pot.seen! < before.price) {
    const pct = Math.round((1 - pot.seen! / before.price) * 100);
    log(state, pot.name, "Ajan", `Fiyat düştü: ${best.title}`, undefined,
      [`${tl(before.price)} → ${tl(pot.seen!)} (%${pct} indirim).`, missing <= 0 ? "Pot yetiyor; senin onayını bekliyor." : `${tl(missing)} daha birikince onayına sunacak.`]);
  }
}

/** Kullanıcı kalan seçeneklerden birini kendisi seçer; offerId verilmezse karar ajana döner. Ödeme yine ayrıca onaylanır. */
export function urunSec(state: State, potId: string, offerId?: string) {
  const pot = potById(state, potId);
  if (pot.payment) throw new Error("Bu potta ödeme yapıldı.");
  if (offerId && !candidates(state, pot).some((o) => o.id === offerId)) throw new Error("Bu seçenek artık uygun değil.");
  pot.secim = offerId;
  pot.note = undefined;
  log(state, pot.name, "Kullanıcı", offerId ? `Seçimi değiştirdin: ${offerById(offerId).title}` : "Seçimi yeniden ajana bıraktın");
  scan(state, pot);
  state.flash = { tone: "tamam", text: offerId ? `Seçim değişti: ${offerById(offerId).title}. Ajan artık bunu izliyor.` : "Seçim yeniden ajanda." };
}

/** Potta birikebilecek en yüksek tutar. Pot dolunca yeni para çekilmez. */
export const tavan = (pot: Pot) => Math.max(pot.target, pot.limit);
export const doluMu = (pot: Pot) => pot.balance >= tavan(pot);

export const tiersOf = (pot: Pot): Tier[] => pot.tiers ?? VARSAYILAN_ORANLAR;
/** Bir harcamadan pota giden tutar; yöntem potun kendi seçimidir. */
export const potaGiden = (pot: Pot, amount: number): number =>
  pot.mode === "kusurat" ? roundUp(amount, 1000) : tierSaving(amount, tiersOf(pot));

export function monthlyRate(pot: Pot): number {
  const aylik = HARCAMALAR.slice(0, 8).reduce((t, [, a]) => t + potaGiden(pot, a), 0);
  return pot.monthly + aylik;
}

export function forecast(state: State, pot: Pot): string {
  if (pot.balance >= pot.target) return "Hedefe ulaştı";
  const ay = Math.ceil((pot.target - pot.balance) / monthlyRate(pot));
  return `Bu hızla ${monthName(state.month + ay)} ayında hedefte`;
}

/** Bir ay ilerler: harcamalar gelir, potlar dolar, ajanlar yeniden tarar. */
export function advance(state: State) {
  if (!state.pots.length) throw new Error("Önce bir pot aç veya örnek potları yükle.");
  if (state.month >= 11) throw new Error("Demo yılı bitti. Baştan başlayabilirsin.");
  state.month += 1;
  state.overrides = {};
  const open = state.pots.filter((p) => !p.payment);
  state.spends = Array.from({ length: 8 }, (_, i) => {
    const [shop, amount] = HARCAMALAR[(state.month * 3 + i) % HARCAMALAR.length];
    let saved = 0;
    open.forEach((pot) => {
      const pay = Math.min(potaGiden(pot, amount), Math.max(0, tavan(pot) - pot.balance));
      pot.balance += pay;
      saved += pay;
    });
    return { shop, amount, saved, ay: state.month };
  });
  state.aktarim = 0;
  for (const pot of open) {
    const pay = Math.min(pot.monthly, Math.max(0, tavan(pot) - pot.balance));
    pot.balance += pay;
    state.aktarim += pay;
  }
  const onceki = state.gecmis ?? [];
  for (const s of state.spends) {
    const kategori = KATEGORI[s.shop];
    const gorulmus = onceki.some((x) => KATEGORI[x.shop] === kategori);
    if (kategori && HASSAS[kategori] && !gorulmus) {
      log(state, "Tüm potlar", "Ajan", `${s.shop} harcamanı gördüm, sormadan önerilerde kullanmadım`, undefined, [HASSAS[kategori], "Bu bilgiyi alışkanlık analizime de katmıyorum."]);
    }
  }
  state.gecmis = [...onceki, ...state.spends];
  const total = state.spends.reduce((t, s) => t + s.saved, 0) + state.aktarim;
  log(state, "Tüm potlar", "Birikim", `Bu ay potlara ${tl(total)} aktı`, undefined, ["Harcamalardan belirlediğin orana göre, ayrıca aylık aktarımlar."]);
  for (const pot of state.pots) scan(state, pot);
  state.flash = { tone: "tamam", text: `${monthName(state.month)} geldi. Potlara para eklendi, ajanlar fiyatları yeniden taradı.` };
}

/**
 * Paranın çıkabildiği tek yer. Yapay zeka bu fonksiyonu çağıramaz.
 * `from` yalnızca sınır denemesi içindir: başka potun parası kullanılamaz.
 */
export function pay(state: State, potId: string, offerId: string, seenPrice: number, from = potId) {
  const pot = potById(state, potId);
  const price = currentPrice(state, offerId);
  const offer = offerById(offerId);
  const stop = (decision: "RED" | "YENIDEN_SOR", text: string) => {
    state.flash = { tone: decision === "RED" ? "red" : "sor", text };
    log(state, pot.name, "Kural motoru", text, decision);
    return decision;
  };
  if (from !== potId) return stop("RED", `Engellendi: ${pot.name} ajanı ${potById(state, from).name} potunun parasını kullanamaz.`);
  if (pot.payment) return stop("RED", "Bu pot için ödeme zaten yapıldı; ikinci kez çekilmedi.");
  if (expired(state, pot)) return stop("RED", `Engellendi: ${pot.name} ajanının yetkisi ${monthName(pot.until)} ayında bitti. Yetki yenilenmeden ödeme yapılamaz.`);
  const why = violation(offer, price, pot, state.month);
  if (why) {
    const karar = stop("RED", `Engellendi: ${offer.title} ${why} (${tl(price)}, sınır ${tl(pot.limit)}).`);
    if (offerId === pot.pick) scan(state, pot); // artık uymayan seçenek ekranda onay beklemesin
    return karar;
  }
  // İstemciden gelen değere güvenilmez: yalnızca ajanın sunduğu seçenek ve sunucunun gösterdiği fiyat onaylanabilir.
  if (offerId !== pot.pick || pot.seen === undefined) return stop("RED", "Engellendi: ajanın sana sunmadığı bir seçenek ödenemez.");
  const approved = Number.isFinite(seenPrice) ? Math.min(seenPrice, pot.seen) : 0;
  if (price > approved) {
    pot.seen = price;
    return stop("YENIDEN_SOR", `Fiyat ${tl(approved)} iken ${tl(price)} oldu. Para çekilmedi, yeniden onayla.`);
  }
  if (price > pot.balance) return stop("RED", `Potta ${tl(pot.balance)} var, ${tl(price - pot.balance)} eksik.`);

  pot.balance -= price;
  pot.payment = { offerId, amount: price, status: "ODENDI", month: state.month };
  log(state, pot.name, "Kullanıcı", `${offer.title} için ${tl(price)} onaylandı.`);
  log(state, pot.name, "Ödeme", `${tl(price)} Paycell ile ödendi (temsili).`, "IZIN");
  state.flash = { tone: "tamam", text: `Ödendi: ${offer.title}, ${tl(price)}. Yalnızca ${pot.name} potundan.` };
  return "IZIN" as const;
}

export function settle(state: State, potId: string, status: "TESLIM" | "IADE") {
  const pot = potById(state, potId);
  if (pot.payment?.status !== "ODENDI") throw new Error("Sonuçlandırılacak ödeme yok.");
  if (status === "IADE") {
    const { amount, offerId } = pot.payment;
    pot.payment = undefined;
    pot.balance += amount;
    pot.iadeler = [...(pot.iadeler ?? []), offerId];
    pot.secim = undefined;
    log(state, pot.name, "Ödeme", `${tl(amount)} pota iade edildi.`);
    state.flash = { tone: "sor", text: `İade edildi: ${tl(amount)} ${pot.name} potuna döndü. Ajan aynı ürünü bir daha önermez.` };
    scan(state, pot);
  } else {
    pot.payment.status = status;
    log(state, pot.name, "Kullanıcı", "Teslim onaylandı.");
    state.flash = { tone: "tamam", text: `${pot.name} tamamlandı.` };
  }
}

/** Demo: sağlayıcı fiyatı onay ekranı açıkken artırır. */
export function raisePrice(state: State, potId: string) {
  const pot = potById(state, potId);
  if (!pot.pick) throw new Error("Takip edilen seçenek yok.");
  state.overrides[pot.pick] = currentPrice(state, pot.pick) + 25_000;
  state.flash = { tone: "sor", text: "Sağlayıcı fiyatı 250 TL artırdı. Ekrandaki eski fiyatla onaylamayı dene." };
}

const LABEL: Record<Category, [string, string]> = {
  ucus: ["Tatil", "✈️"], kulaklik: ["Kulaklık", "🎧"], telefon: ["Telefon", "📱"], bisiklet: ["Bisiklet", "🚲"], abonelik: ["Üyelik", "🎨"], mutfak: ["Mutfak aleti", "🍳"],
};

const TUR_AD: Record<string, string> = {
  robot: "Mutfak robotu", fritöz: "Hava fritözü", "kahve makinesi": "Kahve makinesi", blender: "Blender", "tost makinesi": "Tost makinesi",
};

/** Mutfak aletinin türünü kodla okur; model ulaşılamasa da doğru ürün aranır. */
export function turOf(wish: string): Offer["tur"] {
  const t = wish.toLocaleLowerCase("tr");
  if (/tost/.test(t)) return "tost makinesi";
  if (/fritöz|air ?fryer/.test(t)) return "fritöz";
  if (/kahve makine/.test(t)) return "kahve makinesi";
  if (/blender/.test(t)) return "blender";
  if (/mutfak robot/.test(t)) return "robot";
  return undefined;
}

/** Cümleden kategoriyi kodla çıkarır. */
export function categoryOf(wish: string): Category | undefined {
  const t = wish.toLocaleLowerCase("tr");
  if (/mutfak/.test(t) || turOf(wish)) return "mutfak";
  if (/kulaklık/.test(t)) return "kulaklik";
  if (/telefon/.test(t)) return "telefon";
  if (/bisiklet/.test(t)) return "bisiklet";
  if (/üyeli[kğ]|aboneli[kğ]|yazılım|programı|program(?![a-zçğıöşü])/.test(t)) return "abonelik";
  if (/uçuş|uçak|bilet|tatil|seyahat|gideyim|gideceğim|gidelim|gitmek|kapadokya|izmir|antalya/.test(t)) return "ucus";
  return undefined;
}

/** Cümledeki tutarı kodla okur ("8.000 TL", "8 bin lira"). Bütçeyi model belirlemez. */
export function amountOf(wish: string): number | undefined {
  return butceOku(wish).tutar;
}

/**
 * Günlük dille yazılmış tutarı okur: "20 bini geçmesin", "3000", "2.500,50 TL".
 * Para olduğu açık olan (TL, bin) önce gelir; birimsiz sayı ancak ölçü birimi izlemiyorsa bütçe sayılır.
 * Tutar yazılmış ama kullanılamıyorsa sessizce geçilmez, nedeni döner.
 */
export function butceOku(metin: string, yalnizTutar = false): { tutar?: number; hata?: string } {
  const t = metin.toLocaleLowerCase("tr");
  const sayi = "((?<!\\d\\s?)-\\s?)?(\\d{1,3}(?:\\.\\d{3})+|\\d+)(?:,(\\d{1,2}))?";
  const kat = "(?:\\s*(bin|milyon)(?:i|e|u|a|den|dan|lik|luk)?(?![a-zçğıöşü]))";
  const acik = t.match(new RegExp(`${sayi}(?:${kat}\\s*(?:tl|₺|lira)?|\\s*(?:tl|₺|lira))`)) ?? t.match(new RegExp(`₺\\s*${sayi}`));
  const birimsiz = [...t.matchAll(new RegExp(`(?<![\\d.,])${sayi}(?![\\d.,]*\\d)(?!\\s*(?:saat|gb|tb|kg|litre|lt|dilim|kişi|gün|hafta|ay|yıl|inç|jant|vites|watt|w|mah|adet|[.:]\\d))`, "g"))]
    .find((m) => yalnizTutar || (Number(m[2].replaceAll(".", "")) >= 500 && !/^20[2-3]\d$/.test(m[2])));
  const m = acik ?? birimsiz;
  if (!m) return yalnizTutar ? { hata: "Tutarı okuyamadım. Örnek: 3.000" } : {};
  const lira = (Number(m[2].replaceAll(".", "")) + Number((m[3] ?? "0").padEnd(2, "0")) / 100) * (m[4] === "bin" ? 1000 : m[4] === "milyon" ? 1_000_000 : 1);
  if (m[1] || lira < 100 || lira > 200_000) return { hata: "Bu tutarla pot açılamıyor. Bütçe 100 TL ile 200.000 TL arasında olmalı." };
  return { tutar: Math.round(lira * 100) };
}

/** "Mayıs'a kadar" gibi bir süreyi okur; ajanın yetkisi o ay biter. */
export function sureOku(wish: string): number | undefined {
  const t = wish.toLocaleLowerCase("tr");
  const ay = AYLAR.findIndex((a) => new RegExp(`${a.toLocaleLowerCase("tr")}\\S*(?:\\s+(?:ayına|sonuna|ayı sonuna))?\\s+kadar`).test(t));
  return ay < 0 ? undefined : ay;
}

/** Ajanın cümleden anlayıp gerçekten denetlediği ölçütler; ekranda gösterilir ki eksik kalan istek fark edilsin. */
export function olcutler(pot: Pot): string[] {
  const c = pot.criteria;
  const gun = (d: string) => `${Number(d.slice(8))} ${AYLAR[Number(d.slice(5, 7)) - 1]}`;
  return [
    c.destination, c.tur && TUR_AD[c.tur],
    c.dateFrom && c.dateTo ? `${c.dateFrom.slice(5, 7) === c.dateTo.slice(5, 7) ? Number(c.dateFrom.slice(8)) : gun(c.dateFrom)} – ${gun(c.dateTo)}` : c.dateFrom ? `${gun(c.dateFrom)} ve sonrası` : c.dateTo && `en geç ${gun(c.dateTo)}`,
    c.morningOnly && "sabah", c.refundableOnly && "iade edilebilir", c.noiseCancel && "gürültü engelleyen", c.minBattery && `en az ${c.minBattery} saat pil`,
    c.studentPlan && "öğrenci planı", c.baggage && "bagaj dahil", c.discBrake && "disk frenli", c.minStorage && `en az ${c.minStorage} GB`,
    c.electric === true && "elektrikli", c.electric === false && "elektriksiz", `en çok ${tl(pot.limit)}`,
  ].filter((x): x is string => Boolean(x));
}

/** Bütçe yazılmadıysa katalogdaki fiyat aralığını gösterip sorar; pot açmaz. */
export function taslakCikar(state: State, wish: string): Taslak {
  const category = categoryOf(wish);
  if (!category) return { wish };
  const tur = turOf(wish);
  const fiyat = CATALOG.filter((o) => o.category === category && (!tur || o.tur === tur)).map((o) => currentPrice(state, o.id)).sort((a, b) => a - b);
  const yuvarla = (n: number) => Math.ceil((n * 1.1) / 50_000) * 50_000;
  const oneriler = [...new Set([fiyat[0], fiyat[Math.floor(fiyat.length / 2)], fiyat.at(-1)!].map(yuvarla))];
  return { wish, ad: tur ? TUR_AD[tur] : LABEL[category][0], enAz: fiyat[0], enCok: fiyat.at(-1), oneriler };
}

export const EN_COK_POT = 6;

/** Aynı ad kullanılıyorsa sonuna sıra numarası ekler: "Kulaklık 2". */
function bosAd(state: State, ad: string): string {
  let no = 1;
  const aday = () => (no === 1 ? ad : `${ad} ${no}`);
  while (state.pots.some((p) => p.name === aday())) no++;
  return aday();
}

/** Bütçeye göre varsayılan düzenli aktarım; hedef ay verilirse o aya yetişecek kadar. */
export const aylikTutar = (state: State, target: number, hedefAy?: number) =>
  hedefAy !== undefined && hedefAy > state.month ? Math.ceil(target / (hedefAy - state.month) / 1000) * 1000 : Math.ceil(target / 800) * 100;

export function createPot(state: State, wish: string, istenen: Criteria = {}, butce = amountOf(wish), hedefAy?: number): Pot {
  const category = categoryOf(wish);
  if (!category) throw new Error("Bu ürün demo kataloğunda yok.");
  if (!butce || butce < 10_000 || butce > 20_000_000) throw new Error("Bütçe 100 TL ile 200.000 TL arasında olmalı.");
  if (state.pots.length >= EN_COK_POT) throw new Error(`Demoda en fazla ${EN_COK_POT} pot açılabilir. Yenisi için birini kapat.`);
  const target = butce;
  const tur = turOf(wish);
  const criteria: Criteria = tur ? { ...istenen, tur } : istenen;
  const [label, icon] = LABEL[category];
  const name = category === "ucus" && criteria.destination ? `${criteria.destination} tatili` : criteria.tur ? TUR_AD[criteria.tur] ?? label : label;
  let sira = 1;
  while (state.pots.some((p) => p.id === `yeni${sira}`)) sira++;
  const pot: Pot = {
    id: `yeni${sira}`,
    name: bosAd(state, name),
    icon, category, target, limit: target, until: Math.min(11, state.month + 6), balance: 0, monthly: aylikTutar(state, target, hedefAy), percent: 2,
    wish, criteria, custom: true, scanned: 0, dropped: {},
  };
  // Yetki, paranın birikmesinden önce bitmesin; kullanıcı süre yazdıysa onunki geçerlidir.
  const yazilan = sureOku(wish);
  pot.until = yazilan !== undefined && yazilan >= state.month ? yazilan
    : hedefAy ?? Math.min(11, Math.max(state.month + 6, state.month + Math.ceil(target / monthlyRate(pot))));
  state.pots.push(pot);
  log(state, pot.name, "Kullanıcı", `${pot.name} potu açıldı`, undefined, [`Hedef ${tl(target)}; ajan ${monthName(pot.until)} ayına kadar yetkili.`]);
  scan(state, pot);
  state.flash = { tone: "tamam", text: `${pot.name} potu açıldı. Harcama payına ek olarak ayda ${tl(pot.monthly)} aktarılır; pot sayfasından değiştirebilirsin.` };
  return pot;
}

export function removePot(state: State, potId: string) {
  const pot = potById(state, potId);
  if (pot.payment?.status === "ODENDI") throw new Error("Önce teslimi sonuçlandır.");
  state.pots = state.pots.filter((p) => p !== pot);
  log(state, pot.name, "Kullanıcı", `Pot kapatıldı, ${tl(pot.balance)} Paycell bakiyesine döndü.`);
  state.flash = { tone: "tamam", text: `${pot.name} potu kapatıldı. ${tl(pot.balance)} Paycell bakiyene döndü (temsili).` };
}

/** Rehberli gezintinin adımları; her biri gerçek kurallardan geçer. */
export const TOUR = 9;

function turKur(): State {
  const s = blankState();
  addSample(s, "tatil");
  addSample(s, "kulaklik");
  s.flash = undefined;
  return s;
}

function turUygula(state: State, step: number) {
  state.flash = undefined;
  const tatil = potById(state, "tatil");
  if (step === 1 || step === 3) advance(state);
  if (step === 2) aileKatki(state, "tatil", "Anne", 50_000);
  if (step === 4) raisePrice(state, "tatil");
  if (step === 5 || step === 6) pay(state, "tatil", tatil.pick!, tatil.seen!);
  if (step === 7) settle(state, "tatil", "IADE");
  if (step === 8) pay(state, "tatil", tatil.pick ?? "u1", tatil.seen ?? 0, "kulaklik");
}

/** Adımın anlattığı şey gerçekten oldu mu? */
function turTutarli(state: State, step: number): boolean {
  const t = potById(state, "tatil");
  if (step === 6) return t.payment?.status === "ODENDI";
  if (t.payment) return false;
  if (step === 1) return state.month >= 1;
  if (step === 2) return Boolean(t.ortak?.length);
  if (!t.pick || t.seen === undefined) return false;
  const price = currentPrice(state, t.pick);
  if (step === 3) return t.balance >= t.seen + 25_000;
  // Geri tuşuyla adım tekrarlanırsa artış üst üste binmesin.
  if (step === 4) return price === t.seen + 25_000 && t.balance >= price;
  if (step === 5) return state.flash?.tone === "sor" && t.balance >= t.seen;
  if (step === 8) return state.flash?.tone === "red";
  return true;
}

/**
 * Kullanıcı gezinti sırasında serbestçe dolaşabilir (ay ilerletir, kendisi öder, iade eder).
 * Adım bu yüzden anlatıldığı gibi gerçekleşmezse örnek potlar o adıma kadar yeniden oynatılır;
 * kullanıcının açtığı potlar korunur.
 */
export function tourStep(state: State, step: number): State {
  const ozel = structuredClone(state.pots.filter((p) => p.custom));
  if (step > 0) {
    try {
      turUygula(state, step);
      if (turTutarli(state, step)) return state;
    } catch { /* aşağıda yeniden kurulur */ }
  }
  const s = turKur();
  for (let i = 1; i <= step; i++) turUygula(s, i);
  for (const p of ozel) {
    p.name = bosAd(s, p.name);
    s.pots.push(p);
    scan(s, p); // seçim, yeniden kurulan ayın fiyatıyla görünsün
  }
  s.onerilerGizli = state.onerilerGizli;
  s.kisisellestir = state.kisisellestir;
  s.olay = state.olay;
  s.olayAyi = state.olayAyi;
  return s;
}

/** Siteye ilk girişte pot yoktur; kullanıcı kendisi kurar veya örnekleri yükler. */
export function blankState(): State {
  return { month: 0, pots: [], spends: [], logs: [], overrides: {} };
}

/** Üç örnek pot ekler: tatil, kulaklık, tasarım programı. */
export function addSamples(state: State) {
  for (const pot of initialState().pots) {
    if (state.pots.some((p) => p.id === pot.id)) continue;
    state.pots.push(pot);
    scan(state, pot);
  }
  state.flash = { tone: "tamam", text: "Üç örnek pot yüklendi. Ajanlar seçenekleri taradı." };
}

/** Tek bir örnek pot ekler ("tatil", "kulaklik" veya "tasarim"). */
export function addSample(state: State, id: string) {
  const pot = initialState().pots.find((p) => p.id === id);
  if (!pot) throw new Error("Böyle bir örnek pot yok.");
  if (state.pots.some((p) => p.id === id)) throw new Error("Bu örnek pot zaten yüklü.");
  if (state.pots.length >= EN_COK_POT) throw new Error(`Demoda en fazla ${EN_COK_POT} pot açılabilir. Yenisi için birini kapat.`);
  pot.name = bosAd(state, pot.name);
  state.pots.push(pot);
  scan(state, pot);
  state.flash = { tone: "tamam", text: `${pot.name} potu yüklendi. Ajan seçenekleri taradı.` };
}

export const SAMPLES = [
  { id: "tatil", name: "Kapadokya tatili" },
  { id: "kulaklik", name: "Kulaklık" },
] as const;

export function initialState(): State {
  const pot = (p: Omit<Pot, "scanned" | "dropped">): Pot => ({ ...p, scanned: 0, dropped: {} });
  const state: State = {
    month: 0, spends: [], logs: [], overrides: {},
    pots: [
      pot({ id: "tatil", name: "Kapadokya tatili", icon: "🎈", category: "ucus", target: 600_000, balance: 0, monthly: 150_000, percent: 5, tiers: [{ upTo: 10_000, percent: 20 }, { upTo: 50_000, percent: 10 }, { upTo: null, percent: 5 }], limit: 500_000, until: 5,
        wish: "Haziranın üçüncü haftasında Kapadokya'ya gideyim, sabah uçuşu olsun, iade edilebilsin.",
        criteria: { destination: "Kapadokya", dateFrom: "2027-06-21", dateTo: "2027-06-27", morningOnly: true, refundableOnly: true } }),
      pot({ id: "kulaklik", name: "Kulaklık", icon: "🎧", category: "kulaklik", target: 450_000, balance: 0, monthly: 85_000, percent: 3, limit: 450_000, until: 7,
        wish: "Gürültü engelleyen bir kulaklık, şarjı en az 30 saat gitsin.",
        criteria: { noiseCancel: true, minBattery: 30 } }),
      pot({ id: "tasarim", name: "Tasarım programı", icon: "🎨", category: "abonelik", target: 180_000, balance: 0, monthly: 30_000, percent: 2, limit: 200_000, until: 4,
        wish: "Bir yıllık öğrenci üyeliği, memnun kalmazsam iade alabileyim.",
        criteria: { studentPlan: true, refundableOnly: true } }),
    ],
  };
  for (const p of state.pots) scan(state, p);
  return state;
}

/**
 * Tasarruf: ödenen tutar ile ödemeden önceki 6 ayın ortalama fiyatı arasındaki fark. Kazanç değil, ödenmeyen paradır.
 * Referans ödeme ayına sabittir; ortalamanın üstünde ödenen potlar toplamdan düşülür.
 */
export function tasarruf(state: State): { toplam: number; referans: number; adet: number; yuzde: number } {
  let toplam = 0, referans = 0, adet = 0;
  for (const pot of state.pots) {
    if (!pot.payment) continue;
    const { offerId, amount, month = state.month } = pot.payment;
    const offer = offerById(offerId);
    const ortalama = Math.round(Array.from({ length: 6 }, (_, i) => priceAt(offer, month - 6 + i)).reduce((a, b) => a + b, 0) / 6);
    toplam += ortalama - amount;
    referans += ortalama;
    adet += 1;
  }
  return { toplam, referans, adet, yuzde: referans ? Math.round((toplam / referans) * 100) : 0 };
}

const BEKLE_ESIGI = 8; // yüzde

/**
 * Zamanlama önerisi: kural tabanlıdır ve yalnızca geçmişe bakar, gelecek fiyatı tahmin etmez.
 * Fiyat son 6 ayın en düşüğünün belirgin üstündeyse beklemeyi önerir; ödemeyi engellemez.
 */
export function zamanlama(state: State, pot: Pot): { bekle: boolean; metin: string } | null {
  if (!pot.pick || pot.payment) return null;
  const fiyatlar = history(state, pot.pick).map((p) => p.price);
  const simdi = fiyatlar.at(-1)!;
  const dusuk = Math.min(...fiyatlar);
  const fark = Math.round((simdi / dusuk - 1) * 100);
  if (fark >= BEKLE_ESIGI) return { bekle: true, metin: `Fiyat son 6 ayın en düşüğünden %${fark} yüksek (${tl(dusuk)}). Ajan yarının fiyatını bilemez, geçmişe bakar. Acelen yoksa bekle; karar senin.` };
  return { bekle: false, metin: `${fark > 0 ? `Fiyat son 6 ayın en düşüğüne yakın (${tl(dusuk)}).` : "Fiyat son 6 ayın en düşüğünde."} Yine de düşebilir; ajan yarının fiyatını bilemez, geçmişe bakar.` };
}

/** "Şimdi alma" uyarısının metni; uyarı gerekmiyorsa null. */
export function bekle(state: State, pot: Pot): string | null {
  const z = zamanlama(state, pot);
  return z?.bekle ? z.metin : null;
}

export const AILE = ["Anne", "Baba", "Kardeş"] as const;

/** Ortak pota Paycell transferiyle para gelir (demoda temsili). */
export function aileKatki(state: State, potId: string, uye: string, tutar: number) {
  const pot = potById(state, potId);
  if (!AILE.includes(uye as (typeof AILE)[number])) throw new Error("Bilinmeyen üye.");
  if (pot.payment) throw new Error("Bu pot tamamlandı.");
  if (doluMu(pot)) throw new Error("Bu pot doldu; yeni para eklenmez.");
  if (!Number.isInteger(tutar) || tutar < 10_000 || tutar > 500_000) throw new Error("Transfer 100 TL ile 5.000 TL arasında olmalı.");
  pot.ortak = [...(pot.ortak ?? []), { uye, tutar, ay: state.month }];
  pot.balance += tutar;
  log(state, pot.name, "Birikim", `${uye} ${tl(tutar)} gönderdi`, undefined, ["Paycell para transferi (demoda temsili).", "Para yalnızca bu potun bakiyesine eklendi."]);
  scan(state, pot);
  state.flash = { tone: "tamam", text: `${uye} ${pot.name} potuna ${tl(tutar)} gönderdi.` };
}
