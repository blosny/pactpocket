/** Rehberli gezintinin metinleri. Her adım engine.ts içindeki tourStep ile aynı sıradadır. */
const adim = (metin: string, adres: string, no: number) => ({ metin, url: `/?${adres ? `${adres}&` : ""}gezi=${no}` });

export const ADIMLAR = ([
  ["İki örnek pot kurduk: tatil ve kulaklık. Her hedefin ayrı parası ve ayrı ajanı var.", ""],
  ["Bir ay geçti. Sağdaki harcamaların her birinden, belirlediğin oran kadar para potlara geçti.", ""],
  ["Annen ortak pota 500 TL gönderdi. Pota birlikte biriktirilir, ödemeyi yine sen onaylarsın.", "pot=tatil"],
  ["Bir ay daha geçti ve tatil potu yetti. Ajan kalan uçuşlardan birini seçti, onayını bekliyor.", "pot=tatil"],
  ["Tam bu sırada satıcı fiyatı 250 TL artırdı. Ekranda hâlâ eski fiyat var.", "pot=tatil"],
  ["Eski fiyatla onayladın. Para çekilmedi; yeni fiyat sana yeniden soruldu.", "pot=tatil"],
  ["Yeni fiyatı onayladın. Ödeme yalnızca tatil potundan yapıldı.", "pot=tatil"],
  ["Sorun çıktı ve iade istedin. Para aynı pota döndü.", "pot=tatil"],
  ["Ajan kulaklık potunun parasını kullanmayı denedi ve engellendi. Son söz hep sende.", "sekme=gunluk"],
] as [string, string][]).map(([metin, adres], i) => adim(metin, adres, i));
