/** Rehberli gezintinin metinleri. Her adım engine.ts içindeki tourStep ile aynı sıradadır. */
const adim = (metin: string, adres: string, no: number) => ({ metin, url: `/?${adres ? `${adres}&` : ""}gezi=${no}` });

export const ADIMLAR = ([
  ["İki örnek pot kurduk: tatil ve kulaklık. Her hedefin ayrı parası ve ayrı ajanı var.", ""],
  ["Bir ay geçti. Harcama listendeki her tutardan, belirlediğin oran kadar para potlara geçti.", ""],
  ["Annen ortak pota 500 TL gönderdi. Pota birlikte biriktirilir, ödemeyi yine sen onaylarsın.", "pot=tatil"],
  ["Bir ay daha geçti. Pottaki para bilete yetiyor; ajan uçuşlardan birini seçti, onayını bekliyor.", "pot=tatil"],
  ["Tam bu sırada satıcı fiyatı 250 TL artırdı. Ekranda hâlâ eski fiyat var.", "pot=tatil"],
  ["Örnek olarak eski fiyata onay verdik. Para çekilmedi; yeni fiyat yeniden soruldu.", "pot=tatil"],
  ["Yeni fiyata da örnek onay verdik. Ödeme yalnızca tatil potundan yapıldı (gerçek para yok).", "pot=tatil"],
  ["Diyelim ki sorun çıktı ve iade istedin. Para aynı pota döndü.", "pot=tatil"],
  ["Ajan kulaklık potunun parasını kullanmayı denedi ve engellendi. Kararı yapay zekâ değil, kurallar verdi.", "sekme=gunluk"],
] as [string, string][]).map(([metin, adres], i) => adim(metin, adres, i));
