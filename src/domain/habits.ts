import type { Category } from "./catalog.ts";
import { amountOf, aylikTutar, monthName, type Criteria, type State } from "./engine.ts";
import { tl } from "./money.ts";

/**
 * Harcama alışkanlığı analizi. Tamamen kuralla çalışır; yapay zekâ kullanmaz.
 * İki ilke: (1) kullanıcı ne öğrenildiğini görür ve kapatabilir,
 * (2) hassas harcamalardan yaşam olayı çıkarılmaz, ürün önerisinde kullanılmaz.
 */

export const KATEGORI: Record<string, string> = {
  Market: "market", Kahve: "kafe", "Yemek siparişi": "yemek", "Ulaşım kartı": "ulaşım", Kırtasiye: "kırtasiye",
  Fatura: "fatura", Sinema: "eğlence", Giyim: "giyim", Eczane: "sağlık", Kuyumcu: "takı",
};

/** Özel hayata işaret edebilecek harcamalar; analize ve önerilere girmez. */
export const HASSAS: Record<string, string> = {
  sağlık: "Sağlık harcamasından hastalık veya tedavi çıkarımı yapılmaz.",
  takı: "Takı alımından kendiliğimden yaşam olayı çıkarmam; yalnızca sana sorarım, sen evet dersen öneri yaparım.",
};

const SERBEST = new Set(["kafe", "yemek", "eğlence", "giyim"]);

export type Tarz = "tasarruflu" | "dengeli" | "konforlu";

export interface Profil {
  veriVar: boolean;
  toplam: number;
  enCok?: { kategori: string; yuzde: number };
  tarz: Tarz;
  serbestYuzde: number;
  /** Aramada puan/fiyat dengesinde kabul edilen en ucuzdan sapma çarpanı. */
  tolerans: number;
  kullanilmayan: { kategori: string; ornek: string; neden: string }[];
}

const TOLERANS: Record<Tarz, number> = { tasarruflu: 1.05, dengeli: 1.15, konforlu: 1.25 };

export function profil(state: State): Profil {
  const gecmis = state.gecmis ?? [];
  const kullanilmayan: Profil["kullanilmayan"] = [];
  const toplamlar: Record<string, number> = {};
  for (const s of gecmis) {
    const kategori = KATEGORI[s.shop] ?? "diğer";
    if (HASSAS[kategori]) {
      if (!kullanilmayan.some((k) => k.kategori === kategori)) kullanilmayan.push({ kategori, ornek: s.shop, neden: HASSAS[kategori] });
      continue;
    }
    toplamlar[kategori] = (toplamlar[kategori] ?? 0) + s.amount;
  }
  const toplam = Object.values(toplamlar).reduce((t, a) => t + a, 0);
  const acik = state.kisisellestir !== false;
  if (!toplam) return { veriVar: false, toplam: 0, tarz: "dengeli", serbestYuzde: 0, tolerans: TOLERANS.dengeli, kullanilmayan };
  const serbest = Object.entries(toplamlar).filter(([k]) => SERBEST.has(k)).reduce((t, [, a]) => t + a, 0);
  const serbestYuzde = Math.round((serbest / toplam) * 100);
  const tarz: Tarz = serbestYuzde >= 50 ? "konforlu" : serbestYuzde <= 25 ? "tasarruflu" : "dengeli";
  const [kategori, tutar] = Object.entries(toplamlar).sort((a, b) => b[1] - a[1])[0];
  return {
    veriVar: true, toplam, tarz, serbestYuzde,
    enCok: { kategori, yuzde: Math.round((tutar / toplam) * 100) },
    tolerans: acik ? TOLERANS[tarz] : TOLERANS.dengeli,
    kullanilmayan,
  };
}

export const tolerans = (state: State) => profil(state).tolerans;

export const TARZ_METNI: Record<Tarz, string> = {
  tasarruflu: "Harcamanın çoğu zorunlu giderlerde. Aramada fiyata öncelik veririm: en ucuza çok yakın olanlar arasından seçerim.",
  dengeli: "Harcaman dengeli. Fiyat ile puanı dengede tartarım.",
  konforlu: "Harcamanın yarısı kafe, yemek, eğlence ve giyim gibi keyif kalemlerinde. Puanı yüksek seçeneğe biraz daha pay veririm.",
};

export interface Oneri {
  id: string;
  baslik: string;
  neden: string;
  shop: string; // önerinin dayandığı harcama; arayüz listede işaretler
  /** true ise bu bir soru: kullanıcı evet demeden hiçbir şey önerilmez veya açılmaz. */
  soru?: boolean;
  pot?: { wish: string; criteria: Criteria };
}

type Aday = { neden?: string; id: string; baslik: string; category: Category; wish: string; criteria: Criteria; sonAy?: number };
const ADAY: Record<string, Aday> = {
  balayi: { id: "balayi", baslik: "Antalya balayı tatili", neden: "Düğün sonrası için uçuş.", category: "ucus", wish: "Antalya'ya balayı tatili istiyorum, 6.000 TL", criteria: { destination: "Antalya" }, sonAy: 5 },
  robot: { id: "robot", baslik: "Mutfak robotu", neden: "Yeni mutfağın en pahalı parçalarından.", category: "mutfak", wish: "Yeni ev için mutfak robotu istiyorum, 7.000 TL", criteria: { tur: "robot" } },
  kahve: { id: "kahve", baslik: "Kahve makinesi", neden: "Misafir ve günlük kullanım için.", category: "mutfak", wish: "Evde içmek için kahve makinesi istiyorum, 4.000 TL", criteria: { tur: "kahve makinesi" } },
  tost: { id: "tost", baslik: "Tost makinesi", neden: "Küçük ama ilk günden gereken bir alet.", category: "mutfak", wish: "Tost makinesi istiyorum, 3.000 TL", criteria: { tur: "tost makinesi" } },
  fritoz: { id: "fritoz", baslik: "Hava fritözü", neden: "Fırına göre pratik bir seçenek.", category: "mutfak", wish: "Evde pişirmek için hava fritözü istiyorum, 4.000 TL", criteria: { tur: "fritöz" } },
  bisiklet: { id: "bisiklet", baslik: "Bisiklet", category: "bisiklet", wish: "Şehir içi için disk frenli bir bisiklet istiyorum, 9.000 TL", criteria: { discBrake: true } },
  kulaklik: { id: "kulaklik", baslik: "Kulaklık", category: "kulaklik", wish: "Gürültü engelleyen kablosuz bir kulaklık istiyorum, 4.500 TL", criteria: { noiseCancel: true } },
};

/** Hangi harcama hangi potu düşündürür. Her seferinde en çok harcanandan başlanır. */
const ESLESME: { shop: string; enAz: number; aday: string; cumle: string }[] = [
  { shop: "Ulaşım kartı", enAz: 40_000, aday: "bisiklet", cumle: "Yolun bir kısmını bisikletle gidebilirsin." },
  { shop: "Sinema", enAz: 30_000, aday: "kulaklik", cumle: "Filmleri evde iyi bir sesle izleyebilirsin." },
  { shop: "Yemek siparişi", enAz: 60_000, aday: "fritoz", cumle: "Evde pişirmek zamanla daha ucuza gelebilir." },
  { shop: "Kahve", enAz: 30_000, aday: "kahve", cumle: "Evde kahve makinesi zamanla daha ucuza gelebilir." },
];
const EVLILIK = ["balayi", "robot", "kahve", "tost", "fritoz"];

const potuVar = (state: State, a: Aday) =>
  state.pots.some((p) => p.category === a.category &&
    (a.criteria.tur ? p.criteria.tur === a.criteria.tur : a.criteria.destination ? p.criteria.destination === a.criteria.destination : true));

export interface PlanSatiri { id: string; baslik: string; neden: string; butce: number; aylik: number; acildi: boolean; hedefAy?: number }

/** Evlilik hazırlığı listesi: hepsi bir arada görünür, potu açılan işaretlenir. Kullanıcı "evet" demeden boştur. */
export function evlilikPlani(state: State): PlanSatiri[] {
  if (state.kisisellestir === false || state.olay !== "evlilik") return [];
  return EVLILIK.map((k) => ADAY[k])
    .filter((a) => potuVar(state, a) || (!(state.onerilerGizli ?? []).includes(a.id) && Math.max(state.month, state.olayAyi ?? 0) <= (a.sonAy ?? 11))) // düğünden önceki uçuş balayı diye önerilmez
    .map((a) => {
      const butce = amountOf(a.wish)!;
      const hedefAy = state.olayAyi !== undefined && state.olayAyi > state.month ? Math.max(state.month + 1, Math.min(state.olayAyi, a.sonAy ?? 11)) : undefined;
      return { id: a.id, baslik: a.baslik, neden: a.neden ?? "", butce, hedefAy, aylik: aylikTutar(state, butce, hedefAy), acildi: potuVar(state, a) };
    });
}

/**
 * Harcamalardan pot önerisi. Kullanıcı kapatabilir, her öneri dayandığı harcamayla gelir,
 * zaten potu olan ürün önerilmez ve onaysız pot açılmaz. Aynı anda en çok iki öneri görünür.
 */
export function oneriler(state: State): Oneri[] {
  if (state.kisisellestir === false) return [];
  const gizli = state.onerilerGizli ?? [];
  const harcama = (shop: string) => (state.gecmis ?? []).filter((s) => s.shop === shop).reduce((t, s) => t + s.amount, 0);
  const uygun = (a: Aday) =>
    !gizli.includes(a.id) && state.month <= (a.sonAy ?? 11) && !potuVar(state, a);
  const kuyumcu = harcama("Kuyumcu");
  const sonKuyumcu = (state.gecmis ?? []).filter((s) => s.shop === "Kuyumcu").at(-1);
  const donem = state.month > 1 ? `${state.month} ayda ` : "";
  // Yaşam olayı kendiliğinden varsayılmaz: önce sorulur, kullanıcı evet derse öneriler buna göre gelir.
  if (kuyumcu > 0 && state.olay === "evlilik") {
    return EVLILIK.map((k) => ADAY[k]).filter(uygun)
      .map((a) => ({ id: a.id, baslik: a.baslik, shop: "Kuyumcu", neden: a.neden ?? "", pot: { wish: a.wish, criteria: a.criteria } }));
  }
  const out: Oneri[] = ESLESME
    .map((e) => ({ ...e, toplam: harcama(e.shop), a: ADAY[e.aday] }))
    .filter((e) => e.toplam >= e.enAz && uygun(e.a))
    .sort((x, y) => y.toplam - x.toplam)
    .map((e) => ({ id: e.a.id, baslik: e.a.baslik, shop: e.shop, neden: `${e.shop} için ${donem}${tl(e.toplam)} harcadın. ${e.cumle}`, pot: { wish: e.a.wish, criteria: e.a.criteria } }));
  if (kuyumcu > 0 && !state.olay && !gizli.includes("evlilik")) {
    out.unshift({
      id: "evlilik", soru: true, shop: "Kuyumcu", baslik: "Evlilik hazırlığın mı var?",
      neden: `${monthName(sonKuyumcu?.ay ?? state.month)} hareketlerinde ${tl(sonKuyumcu!.amount)} tutarında kuyumcu harcaması var. Evet dersen buna uygun potlar önerebilirim.`,
    });
  }
  return out.slice(0, 2);
}
