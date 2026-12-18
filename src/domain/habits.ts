import type { Criteria, State } from "./engine.ts";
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
  /** true ise bu bir soru: kullanıcı evet demeden hiçbir şey önerilmez veya açılmaz. */
  soru?: boolean;
  potlar: { wish: string; criteria: Criteria }[];
}

/**
 * Harcamalardan pot önerisi. Yalnızca hassas olmayan kategoriler kullanılır;
 * kullanıcı kapatabilir, her öneri "neden" cümlesiyle gelir ve onaysız pot açılmaz.
 */
export function oneriler(state: State): Oneri[] {
  if (state.kisisellestir === false) return [];
  const gizli = state.onerilerGizli ?? [];
  const toplam = (k: string) => (state.gecmis ?? []).filter((s) => KATEGORI[s.shop] === k).reduce((t, s) => t + s.amount, 0);
  const varMi = (kategori: string) => state.pots.some((p) => p.category === kategori);
  const out: Oneri[] = [];
  const ulasim = toplam("ulaşım");
  if (ulasim >= 40_000 && !varMi("bisiklet") && !gizli.includes("bisiklet")) {
    out.push({ id: "bisiklet", baslik: "Bisiklet potu", neden: `Ulaşım kartına ${tl(ulasim)} harcadın.`, potlar: [{ wish: "Şehir içi için disk frenli bir bisiklet istiyorum, 9.000 TL", criteria: { discBrake: true } }] });
  }
  const eglence = toplam("eğlence");
  if (eglence >= 30_000 && !varMi("kulaklik") && !gizli.includes("kulaklik")) {
    out.push({ id: "kulaklik", baslik: "Kulaklık potu", neden: `Sinema ve eğlenceye ${tl(eglence)} harcadın.`, potlar: [{ wish: "Gürültü engelleyen kablosuz bir kulaklık istiyorum, 4.500 TL", criteria: { noiseCancel: true } }] });
  }
  // Yaşam olayı: kendiliğinden varsayılmaz, soru olarak sorulur.
  const taki = toplam("takı");
  if (taki > 0 && !gizli.includes("evlilik")) {
    out.unshift({
      id: "evlilik", soru: true, baslik: "Bir hazırlık içinde misin?",
      neden: `Kuyumcuda ${tl(taki)} harcama gördüm. Evlilik gibi bir hazırlık varsa sana uygun potlar önerebilirim.`,
      potlar: [
        { wish: "Antalya'ya balayı için tatil istiyorum, 9.000 TL", criteria: { destination: "Antalya" } },
        { wish: "Yeni ev için mutfak robotu istiyorum, 7.000 TL", criteria: { tur: "robot" } },
      ],
    });
  }
  return out;
}
