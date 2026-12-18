import { CATALOG, priceAt, type Category, type Offer } from "./catalog.ts";
import { HASSAS, KATEGORI, tolerans } from "./habits.ts";
import { tl } from "./money.ts";
import { percentOf, roundUp } from "./savings.ts";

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
  wish: string;
  criteria: Criteria;
  limit: number; // ajanın yetki sınırı
  until: number; // yetkinin geçerli olduğu son ay (0 = Ocak 2027)
  pick?: string; // ajanın takip ettiği seçenek
  note?: Note; // modelin yazdığı gerekçe
  seen?: number; // kullanıcıya gösterilen fiyat
  custom?: boolean; // kullanıcının cümleyle açtığı pot
  scanned: number;
  dropped: Record<string, number>;
  payment?: { offerId: string; amount: number; status: "ODENDI" | "TESLIM" };
}

export interface Spend {
  shop: string;
  amount: number;
  saved: number;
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

export interface State {
  month: number;
  pots: Pot[];
  spends: Spend[];
  gecmis?: Spend[]; // tüm aylar; alışkanlık analizi için
  kisisellestir?: boolean; // false ise harcama alışkanlığı aramayı ve pot önerilerini etkilemez
  onerilerGizli?: string[]; // kullanıcının "şimdi değil" dediği öneriler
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

/** En ucuzun %15 fazlasına kadar olanlar arasında en yüksek puanlıyı seçer; pot yetiyorsa yetenlerden. */
export function bestValue(state: State, pot: Pot): Offer | undefined {
  const all = candidates(state, pot);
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
  if (!cheapest || cheapest.id === pick.id) return `Uyanların en ucuzu, puanı ${puan(pick.rating)}.`;
  const extra = currentPrice(state, pick.id) - currentPrice(state, cheapest.id);
  const perks = pick.perks.filter((p) => !cheapest.perks.includes(p));
  if (extra <= 0) return `Puanı ${puan(pick.rating)}, fiyatı da uygun.`;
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

export function monthlyRate(pot: Pot): number {
  const ortalama = HARCAMALAR.slice(0, 8).reduce((t, [, a]) => t + a, 0);
  return pot.monthly + percentOf(ortalama, pot.percent);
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
    open.forEach((pot, sira) => {
      const pay = percentOf(amount, pot.percent) + (sira === 0 ? roundUp(amount, 1000) : 0);
      pot.balance += pay;
      saved += pay;
    });
    return { shop, amount, saved };
  });
  for (const pot of open) pot.balance += pot.monthly;
  const onceki = state.gecmis ?? [];
  for (const s of state.spends) {
    const kategori = KATEGORI[s.shop];
    const gorulmus = onceki.some((x) => KATEGORI[x.shop] === kategori);
    if (kategori && HASSAS[kategori] && !gorulmus) {
      log(state, "Tüm potlar", "Ajan", `${s.shop} harcamanı gördüm, sormadan önerilerde kullanmadım`, undefined, [HASSAS[kategori], "Bu bilgiyi alışkanlık analizime de katmıyorum."]);
    }
  }
  state.gecmis = [...onceki, ...state.spends];
  const total = state.spends.reduce((t, s) => t + s.saved, 0) + open.reduce((t, p) => t + p.monthly, 0);
  log(state, "Tüm potlar", "Birikim", `Bu ay potlara ${tl(total)} aktı`, undefined, ["Harcamalardan küsurat ve yüzde, ayrıca aylık aktarımlar."]);
  for (const pot of state.pots) scan(state, pot);
  state.flash = { tone: "tamam", text: `${monthName(state.month)} geldi. Potlar doldu, ajanlar fiyatları yeniden taradı.` };
}

/**
 * Paranın çıkabildiği tek yer. Yapay zekâ bu fonksiyonu çağıramaz.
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
  if (why) return stop("RED", `Engellendi: ${offer.title} ${why} (${tl(price)}, sınır ${tl(pot.limit)}).`);
  // İstemciden gelen değere güvenilmez: yalnızca ajanın sunduğu seçenek ve sunucunun gösterdiği fiyat onaylanabilir.
  if (offerId !== pot.pick || pot.seen === undefined) return stop("RED", "Engellendi: ajanın sana sunmadığı bir seçenek ödenemez.");
  const approved = Number.isFinite(seenPrice) ? Math.min(seenPrice, pot.seen) : 0;
  if (price > approved) {
    pot.seen = price;
    return stop("YENIDEN_SOR", `Fiyat ${tl(approved)} iken ${tl(price)} oldu. Para çekilmedi, yeniden onayla.`);
  }
  if (price > pot.balance) return stop("RED", `Potta ${tl(pot.balance)} var, ${tl(price - pot.balance)} eksik.`);

  pot.balance -= price;
  pot.payment = { offerId, amount: price, status: "ODENDI" };
  log(state, pot.name, "Kullanıcı", `${offer.title} için ${tl(price)} onaylandı.`);
  log(state, pot.name, "Ödeme", `${tl(price)} sahte Paycell ile ödendi.`, "IZIN");
  state.flash = { tone: "tamam", text: `Ödendi: ${offer.title}, ${tl(price)}. Yalnızca ${pot.name} potundan.` };
  return "IZIN" as const;
}

export function settle(state: State, potId: string, status: "TESLIM" | "IADE") {
  const pot = potById(state, potId);
  if (pot.payment?.status !== "ODENDI") throw new Error("Sonuçlandırılacak ödeme yok.");
  if (status === "IADE") {
    const { amount } = pot.payment;
    pot.payment = undefined;
    pot.balance += amount;
    log(state, pot.name, "Ödeme", `${tl(amount)} pota iade edildi.`);
    state.flash = { tone: "sor", text: `İade edildi: ${tl(amount)} ${pot.name} potuna döndü. Ajan aramaya devam ediyor.` };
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

/** Cümleden kategoriyi kodla çıkarır. */
export function categoryOf(wish: string): Category | undefined {
  const t = wish.toLocaleLowerCase("tr");
  if (/mutfak|fritöz|airfryer|air fryer|blender|kahve makinesi/.test(t)) return "mutfak";
  if (/kulaklık/.test(t)) return "kulaklik";
  if (/telefon/.test(t)) return "telefon";
  if (/bisiklet/.test(t)) return "bisiklet";
  if (/üyeli[kğ]|aboneli[kğ]|yazılım|programı|program(?![a-zçğıöşü])/.test(t)) return "abonelik";
  if (/uçuş|uçak|bilet|tatil|seyahat|gideyim|gideceğim|gidelim|gitmek|kapadokya|izmir|antalya/.test(t)) return "ucus";
  return undefined;
}

/** Cümledeki tutarı kodla okur ("8.000 TL", "8 bin lira"). Bütçeyi model belirlemez. */
export function amountOf(wish: string): number | undefined {
  const m = wish.toLocaleLowerCase("tr").match(/(\d{1,3}(?:\.\d{3})+|\d+)\s*(bin)?\s*(tl|₺|lira)/);
  if (!m) return undefined;
  const tlAmount = Number(m[1].replaceAll(".", "")) * (m[2] ? 1000 : 1);
  return tlAmount >= 100 && tlAmount <= 200_000 ? tlAmount * 100 : undefined;
}

export function createPot(state: State, wish: string, criteria: Criteria = {}): Pot {
  const category = categoryOf(wish);
  if (!category) throw new Error("Bunu henüz alamıyorum. Katalogda uçuş, kulaklık, telefon, mutfak aleti, bisiklet ve üyelik var.");
  if (state.pots.length >= 6) throw new Error("Demoda en fazla 6 pot açılabilir.");
  const prices = CATALOG.filter((o) => o.category === category).map((o) => o.base).sort((a, b) => a - b);
  const target = amountOf(wish) ?? prices[Math.floor(prices.length / 2)];
  const [label, icon] = LABEL[category];
  const name = category === "ucus" && criteria.destination ? `${criteria.destination} tatili` : label;
  const n = state.pots.filter((p) => p.custom).length + 1;
  const pot: Pot = {
    id: `yeni${state.month}-${n}-${state.pots.length}`,
    name: state.pots.some((p) => p.name === name) ? `${name} ${n + 1}` : name,
    icon, category, target, limit: target, until: Math.min(11, state.month + 6), balance: 0, monthly: Math.ceil(target / 800) * 100, percent: 2,
    wish, criteria, custom: true, scanned: 0, dropped: {},
  };
  state.pots.push(pot);
  log(state, pot.name, "Kullanıcı", `${pot.name} potu açıldı`, undefined, [`Hedef ${tl(target)}; ajan ${monthName(pot.until)} ayına kadar yetkili.`]);
  scan(state, pot);
  state.flash = { tone: "tamam", text: `${pot.name} potu açıldı, ajanı aramaya başladı.` };
  return pot;
}

export function removePot(state: State, potId: string) {
  const pot = potById(state, potId);
  if (!pot.custom) throw new Error("Örnek potlar kapatılamaz.");
  if (pot.payment?.status === "ODENDI") throw new Error("Önce teslimi sonuçlandır.");
  state.pots = state.pots.filter((p) => p !== pot);
  log(state, pot.name, "Kullanıcı", `Pot kapatıldı, ${tl(pot.balance)} Paycell bakiyesine döndü.`);
  state.flash = { tone: "tamam", text: `${pot.name} potu kapatıldı.` };
}

/** Otomatik turun adımları; her biri gerçek kurallardan geçer. */
export const TOUR = 8;
export function tourStep(state: State, step: number): State {
  if (step === 0) {
    const s = blankState();
    addSample(s, "tatil");
    addSample(s, "kulaklik");
    return s;
  }
  state.flash = undefined;
  const tatil = potById(state, "tatil");
  if (step === 1 || step === 2) advance(state);
  if (step === 3) raisePrice(state, "tatil");
  if (step === 4 || step === 5) pay(state, "tatil", tatil.pick!, tatil.seen!);
  if (step === 6) settle(state, "tatil", "IADE");
  if (step === 7) pay(state, "tatil", tatil.pick!, tatil.seen!, "kulaklik");
  return state;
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
  state.pots.push(pot);
  scan(state, pot);
  state.flash = { tone: "tamam", text: `${pot.name} potu yüklendi. Ajanı seçenekleri taradı.` };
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
      pot({ id: "tatil", name: "Kapadokya tatili", icon: "🎈", category: "ucus", target: 600_000, balance: 180_000, monthly: 60_000, percent: 5, limit: 500_000, until: 5,
        wish: "Haziranın üçüncü haftasında Kapadokya'ya gideyim, sabah uçuşu olsun, iade edilebilsin.",
        criteria: { destination: "Kapadokya", dateFrom: "2027-06-21", dateTo: "2027-06-27", morningOnly: true, refundableOnly: true } }),
      pot({ id: "kulaklik", name: "Kulaklık", icon: "🎧", category: "kulaklik", target: 450_000, balance: 90_000, monthly: 40_000, percent: 3, limit: 450_000, until: 7,
        wish: "Gürültü engelleyen bir kulaklık, şarjı en az 30 saat gitsin.",
        criteria: { noiseCancel: true, minBattery: 30 } }),
      pot({ id: "tasarim", name: "Tasarım programı", icon: "🎨", category: "abonelik", target: 180_000, balance: 30_000, monthly: 15_000, percent: 2, limit: 200_000, until: 4,
        wish: "Bir yıllık öğrenci üyeliği, memnun kalmazsam iade alabileyim.",
        criteria: { studentPlan: true, refundableOnly: true } }),
    ],
  };
  for (const p of state.pots) scan(state, p);
  return state;
}
