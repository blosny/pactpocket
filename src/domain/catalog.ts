// Temsili katalog: firmalar, ürünler, puanlar ve fiyatlar gerçek değildir.
export type Category = "ucus" | "kulaklik" | "telefon" | "bisiklet" | "abonelik" | "mutfak";

export interface Offer {
  id: string;
  category: Category;
  title: string;
  seller: string;
  base: number; // kuruş
  rating: number; // 5 üzerinden
  perks: string[];
  refundable: boolean;
  destination?: string;
  date?: string;
  morning?: boolean;
  baggage?: boolean;
  noiseCancel?: boolean;
  battery?: number; // saat
  storage?: number; // GB
  electric?: boolean;
  tur?: "robot" | "fritöz" | "kahve makinesi" | "blender" | "tost makinesi";
  student?: boolean;
}

type Extra = Partial<Offer>;
const item = (category: Category) => (id: string, seller: string, title: string, fiyat: number, rating: number, perks: string[], extra: Extra = {}): Offer => ({
  id, category, seller, title, rating, perks, base: fiyat * 100, refundable: true, ...extra,
});
const ucus = (id: string, seller: string, destination: string, date: string, saat: string, fiyat: number, rating: number, baggage: boolean, refundable = true): Offer =>
  item("ucus")(id, seller, `İstanbul → ${destination}, ${saat}`, fiyat, rating, [baggage ? "15 kg bagaj dahil" : "yalnızca el bagajı"],
    { destination, date, baggage, refundable, morning: saat < "12:00" });
const kulaklik = item("kulaklik");
const telefon = item("telefon");
const bisiklet = item("bisiklet");
const uyelik = item("abonelik");
const mutfak = item("mutfak");

export const CATALOG: Offer[] = [
  ucus("u1", "Bulut Havayolu", "Kapadokya", "2027-06-21", "07:40", 3190, 4.0, false),
  ucus("u2", "Martı Air", "Kapadokya", "2027-06-21", "19:15", 2980, 4.1, false, false),
  ucus("u3", "Peri Havayolu", "Kapadokya", "2027-06-22", "10:05", 3420, 4.7, true),
  ucus("u4", "Martı Air", "Kapadokya", "2027-06-23", "09:30", 3150, 3.9, false, false),
  ucus("u5", "Peri Havayolu", "Kapadokya", "2027-06-23", "13:30", 6900, 4.8, true),
  ucus("u6", "Bulut Havayolu", "Kapadokya", "2027-07-02", "09:00", 2500, 4.0, false),
  ucus("u7", "Martı Air", "İzmir", "2027-06-21", "08:20", 2100, 4.1, false, false),
  ucus("u8", "Bulut Havayolu", "İzmir", "2027-06-22", "16:45", 2650, 4.0, false),
  ucus("u9", "Peri Havayolu", "Antalya", "2027-06-21", "06:55", 2800, 4.7, true),
  ucus("u10", "Peri Havayolu", "Kapadokya", "2027-06-24", "08:50", 3350, 4.6, true),
  ucus("u11", "Bulut Havayolu", "İzmir", "2027-06-25", "09:10", 2450, 4.5, true),

  kulaklik("e1", "Sesli Market", "Nova Q40 kablosuz kulaklık", 3690, 4.2, ["1 yıl garanti"], { noiseCancel: true, battery: 40 }),
  kulaklik("e2", "TeknoRaf", "Aria Lite kablosuz kulaklık", 2190, 3.9, ["1 yıl garanti"], { noiseCancel: false, battery: 35 }),
  kulaklik("e3", "Sesli Market", "Echo Max stüdyo kulaklık", 6750, 4.8, ["3 yıl garanti"], { noiseCancel: true, battery: 50 }),
  kulaklik("e4", "Dijital Çarşı", "Pulse ANC kulak içi", 3150, 4.3, ["1 yıl garanti"], { noiseCancel: true, battery: 24 }),
  kulaklik("e5", "TeknoRaf", "Orbit 700 kablosuz kulaklık", 4290, 4.4, ["2 yıl garanti"], { noiseCancel: true, battery: 45, refundable: false }),
  kulaklik("e6", "Dijital Çarşı", "Koza 5 kablosuz kulaklık", 3940, 4.7, ["2 yıl garanti", "hızlı şarj"], { noiseCancel: true, battery: 38 }),
  kulaklik("e7", "TeknoRaf", "Mono Air kablosuz kulaklık", 3390, 3.8, ["6 ay garanti"], { noiseCancel: true, battery: 30 }),

  telefon("t1", "TeknoRaf", "Luma A5, 128 GB", 11900, 4.0, ["2 yıl garanti"], { storage: 128 }),
  telefon("t2", "Dijital Çarşı", "Vera 12, 256 GB", 14500, 4.5, ["2 yıl garanti", "hızlı şarj"], { storage: 256 }),
  telefon("t3", "Sesli Market", "Kuzey S, 256 GB", 13750, 4.1, ["1 yıl garanti"], { storage: 256 }),
  telefon("t4", "TeknoRaf", "Luma Pro, 512 GB", 22900, 4.7, ["2 yıl garanti", "üç kamera"], { storage: 512 }),

  bisiklet("b1", "Pedal Evi", "Yol 24 vites şehir bisikleti", 7400, 4.1, ["2 yıl kadro garantisi"], { electric: false }),
  bisiklet("b2", "Rota Spor", "Meşe dağ bisikleti", 7950, 4.6, ["5 yıl kadro garantisi", "disk fren"], { electric: false }),
  bisiklet("b3", "Pedal Evi", "Sade katlanır bisiklet", 5900, 3.9, ["metroya sığar"], { electric: false }),
  bisiklet("b4", "Rota Spor", "Volt elektrikli bisiklet", 24500, 4.4, ["60 km menzil"], { electric: true }),

  uyelik("a1", "Çizgi Studio", "Tasarım programı, yıllık öğrenci", 1420, 4.3, ["2 cihaz"], { student: true }),
  uyelik("a2", "Çizgi Studio", "Tasarım programı, yıllık standart", 2960, 4.4, ["5 cihaz"], { student: false }),
  uyelik("a3", "Palet", "Palet Pro, yıllık öğrenci", 990, 4.0, ["1 cihaz"], { student: true, refundable: false }),
  uyelik("a4", "Atölye", "Atölye yıllık öğrenci", 1360, 3.8, ["1 cihaz"], { student: true }),
  uyelik("a5", "Fırça", "Fırça Plus, yıllık öğrenci", 1540, 4.8, ["3 cihaz", "200 GB bulut"], { student: true }),

  mutfak("m1", "Evim Teknoloji", "Şef Pro mutfak robotu, 1000 W", 6400, 4.5, ["2 yıl garanti", "6 hazne"], { tur: "robot" }),
  mutfak("m2", "TeknoRaf", "Mikser Plus mutfak robotu", 3900, 4.0, ["2 yıl garanti"], { tur: "robot" }),
  mutfak("m3", "Evim Teknoloji", "Hava fritözü 5 litre", 3200, 4.4, ["2 yıl garanti"], { tur: "fritöz" }),
  mutfak("m4", "Dijital Çarşı", "Barista otomatik kahve makinesi", 8900, 4.7, ["3 yıl garanti", "süt köpürtücü"], { tur: "kahve makinesi" }),
  mutfak("m5", "TeknoRaf", "Kompakt blender seti", 1850, 3.9, ["1 yıl garanti"], { refundable: false, tur: "blender" }),
  mutfak("m6", "Evim Teknoloji", "Çıtır tost makinesi, 4 dilim", 2400, 4.5, ["2 yıl garanti", "çıkarılabilir plaka"], { tur: "tost makinesi" }),
  mutfak("m7", "Dijital Çarşı", "Pratik tost makinesi, 2 dilim", 1650, 4.0, ["2 yıl garanti"], { tur: "tost makinesi" }),
  mutfak("m8", "TeknoRaf", "Usta ızgara ve tost makinesi", 3850, 4.7, ["3 yıl garanti", "ısı ayarı"], { tur: "tost makinesi" }),
  mutfak("m9", "Dijital Çarşı", "Usta Mini mutfak robotu", 4350, 4.6, ["3 yıl garanti"], { tur: "robot" }),
  mutfak("m10", "TeknoRaf", "Geniş hava fritözü, 7 litre", 3550, 4.6, ["2 yıl garanti", "çift hazne"], { tur: "fritöz" }),
  mutfak("m11", "Evim Teknoloji", "Sabah filtre kahve makinesi", 3100, 4.3, ["2 yıl garanti"], { tur: "kahve makinesi" }),
];

const DALGA = [1.06, 1.02, 0.94, 1.0, 0.9, 0.96, 1.04, 0.93];

/** Fiyat aydan aya değişir; her seçenek dalganın farklı yerinden başlar. Geçmiş aylar negatiftir. */
export function priceAt(offer: Offer, month: number): number {
  const sira = CATALOG.findIndex((o) => o.id === offer.id);
  const n = DALGA.length;
  return Math.round((offer.base * DALGA[(((month + sira) % n) + n) % n]) / 100) * 100;
}
