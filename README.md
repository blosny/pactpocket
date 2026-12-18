# PactPocket

**Sen harcarken biriksin, ajanın fiyatı kollasın, ödemeyi sen onayla.**

PactPocket, Paycell içinde çalışacak şekilde tasarlanan bir özelliğin web demosudur. Her hedefin ayrı bir potu ve o pota bağlı bir alışveriş ajanı vardır.

> Bu bir prototiptir. Harcamalar, ödeme, firmalar ve fiyatlar temsilidir; gerçek para hareketi ve gerçek Paycell entegrasyonu yoktur.

![Açılış ekranı](docs/giris.png)

Site pot olmadan açılır ve üç yol sunar: rehberle 9 adımlık gezinti ("İleri" ile kendi hızında), örnek pot veya cümleyle kendi pot. Gezinti sırasında serbestçe dolaşılabilir; adımlar kaldığı yerden sürer.

![Pot detayı ve ajan seçimi](docs/ana-sayfa.png)

Her pot kendi sayfasında ajanın seçimini, gerekçesini, **kalan seçenekleri yan yana** ve elenenlerin nedenini gösterir. Sağda ailenin katkıları ve fiyat geçmişi durur. Ajanın ne yaptığı ve kural motorunun kararları **Ajan günlüğü** sekmesindedir.

## Demo akışı

Üstteki rehber sıradaki hareketi söyler: **Pot kur → Biriksin → Onayla → Teslim**.

1. **Pot kur:** rehberli gezintiyi başlat, örnek potu yükle veya "Yazın disk frenli bir bisiklet almak istiyorum, 9.000 TL" gibi bir cümle yaz. Katalogda uçuş, kulaklık, telefon, mutfak aleti, bisiklet ve üyelik var (anlaşmalı satıcılar ve fiyatlar temsilidir). Bütçe yazılmazsa sistem kendisi belirlemez, katalogdaki aralığı gösterip sorar; katalogda olmayan ürün açıkça söylenir.
2. **Biriksin:** "1 ay ilerlet" ile harcamalar gelir, harcamanın düştüğü tutar aralığına göre belirlediğin oran (örn. 0–100 TL %10) potlara dolar; ajanlar fiyatı yeniden tarar ve fiyat düşerse akışa bildirim düşer.
3. **Onayla:** pot yetince ajan gerekçesiyle öneri sunar. "Fiyatı artır" dedikten sonra onaylarsan para çekilmez, yeni fiyatla tekrar sorulur.
4. **Teslim:** geldi onayı veya iade; iade parayı aynı pota döndürür.

**Birikim yöntemi (pot başına seçilir):** harcamanın düştüğü aralığa göre oran (örn. 0–100 TL %10) ya da küsuratı yukarı yuvarlama. **Ortak pot:** aile veya arkadaşlar Paycell transferiyle pota para gönderir (demoda temsilî). **"Şimdi almamanı öneririm":** fiyat son 6 ayın en düşüğünün belirgin üstündeyse ajan beklemeyi önerir; karar yine kullanıcıdadır. **Tasarruf göstergesi:** ödenen fiyat ile son 6 ayın en yüksek fiyatı arasındaki fark (kâr değil, ödenmeyen para).

Her ajana tutar sınırının yanında **yetki süresi** de verilir; süre dolunca ajan aramayı bırakır, ödeme reddedilir ve kullanıcı "Yetkiyi 3 ay uzat" der.

Ajan günlüğündeki "Kuralları dene" bölümü başka potun parasıyla ve sınır üstü ödemeyi dener; ikisi de kural motorunda durur.

![Harcamalarına göre öneri ve analiz](docs/oneri.png)

**Harcama analizi (isteğe bağlı, kapatılabilir):** harcamalara göre pot önerileri çıkar (yemek siparişi → hava fritözü potu gibi) ve öneriye yol açan satır harcama listesinde işaretlenir. Zaten potu olan ürün önerilmez. Kuyumcu harcaması gibi özel hayata işaret edebilecek bir kalem görürse varsayım yapmaz, **soru sorar**: "Evlilik hazırlığın mı var?" Evet dersen öneriler buna göre değişir (balayı, ev eşyası), potu yine kullanıcı açar; hayır dersen bir daha sormaz. Sağlık harcamalarından hiçbir çıkarım yapılmaz. Analiz yalnızca kuralla çalışır; harcama verisi yapay zekâ servisine gönderilmez.

![Sınır aşımı engellenir](docs/engel.png)

## Nasıl çalışır?

```mermaid
flowchart LR
    A[Harcama] -->|aralığa göre oran| B[Hedef potu]
    B --> C[Potun ajanı tarar ve izler]
    C --> D{Pot yetiyor mu?}
    D -->|Hayır| C
    D -->|Evet| E[Kullanıcı onayı]
    E --> F{Kural motoru}
    F -->|İzin| G[Sahte Paycell ödemesi]
    F -->|Yeniden sor| E
    F -->|Red| H[Para çekilmez]
    G --> I{Sorun var mı?}
    I -->|Evet| B
    I -->|Hayır| J[Tamamlandı]
```

## Ajanın yetkisi

| Ajan ne yapabilir? | Ne yapamaz? |
|---|---|
| Kendi potunun kategorisinde arar | Başka potun parasını kullanamaz |
| Ölçüte uymayanı eler ve nedenini yazar | Yetki sınırını değiştiremez |
| Fiyatı her ay yeniden kontrol eder | Onaysız ödeme yapamaz |
| Gerekçesiyle bir seçenek önerir | Katalogda olmayan seçenek uyduramaz |

## Yapay zekâ nerede, kural nerede?

Gemini iki iş yapar: kullanıcının cümlesini arama ölçütlerine çevirir ve ölçütleri geçen adaylardan birini fiyat, puan ve özellikleri tartarak seçer. Cevabı kodda denetlenir. **Para kararını model değil, düz kod verir**; modelin ödeme aracı yoktur.

```mermaid
sequenceDiagram
    participant K as Kullanıcı
    participant G as Gemini
    participant M as Kural motoru
    participant P as Sahte Paycell
    K->>G: "Haziranda sabah uçuşu, iade edilebilsin"
    G-->>M: Arama ölçütleri
    M->>G: Ölçütleri geçen adaylar
    G-->>K: Öneri ve gerekçesi
    K->>M: Gördüğüm fiyatı onaylıyorum
    alt Hepsi uygun
        M->>P: Ödeme
    else Fiyat arttı
        M-->>K: Yeni fiyatla yeniden onay
    else Kurala uymuyor
        M-->>K: Red ve nedeni
    end
```

Modele yalnızca pottaki istek cümlesi ve temsili katalog gider; bakiye, ad veya ödeme bilgisi gitmez. Anahtar yoksa demo kural tabanlı gerekçeyle çalışır ve bunu ekranda belirtir.

## Her karar kayıt altında

Ajan günlüğü kayıtları aya göre gruplar ve türüne göre ayırır: ajan, para, güvenlik, kullanıcı.

## Mimari

```mermaid
flowchart TB
    U[Tarayıcı] --> N[Next.js sayfaları ve sunucu eylemleri]
    N --> E[Motor: potlar, aylar, ajan elemesi, ödeme kuralları]
    N --> G[Gemini istemcisi]
    E --> C[(Temsili katalog)]
    N --> D[(Ziyaretçi başına JSON durumu)]
```

## Çalıştırma

Node.js 24 veya üstü gerekir.

```bash
npm install
npm run dev      # http://localhost:3000
npm test
```

Yapay zekâ için (isteğe bağlı): `env.example` dosyasını `.env.local` adıyla kopyalayın, [Google AI Studio](https://aistudio.google.com/apikey) anahtarınızı yazın ve sunucuyu yeniden başlatın. Ücretsiz katmanda gönderilen veriler Google tarafından ürün geliştirmede kullanılabildiği için gerçek kişisel veri yazmayın. Varsayılan model `gemini-3.5-flash-lite`; meşgul veya kotası dolmuşsa sıradaki hafif model denenir. `GEMINI_MODEL` ile başka model öne alınabilir.

## Şu anki durum

| Parça | Durum |
|---|---|
| Potlar, cümleyle pot açma, birikim, hedef tahmini | Çalışıyor (harcamalar temsili) |
| Fiyat geçmişi grafiği, rehberli gezinti, harcama analizi ve öneri | Çalışıyor (fiyatlar temsili) |
| Ajan elemesi, fiyat takibi, onay, iade, sınırlar | Çalışıyor, testli |
| Gemini bağlantısı | Çalışıyor; gerçek anahtarla denendi |
| Ödeme ve katalog | Sahte sağlayıcı, temsili ürünler |
| Kullanıcı girişi | Yok; her ziyaretçiye çerezle ayrı demo durumu |
| İnternette yayın | Vercel'de, ekip denemesi için (durum geçici) |
| KVKK / gizlilik | Hesap ve kişisel veri istenmez; yalnızca rastgele kimlikli demo çerezi tutulur. Sitede `/gizlilik` sayfası ve form altında uyarı var |

## Gizlilik ve KVKK

- Hesap, e-posta, telefon veya kimlik bilgisi istenmez; demo verileri temsilidir.
- Tarayıcıda yalnızca rastgele kimlikli `pp_demo` çerezi (30 gün) bulunur; reklam veya izleme için kullanılmaz. Demo durumu sunucuda bu kimlikle geçici tutulur, "Baştan başla" ile silinir.
- Pot açarken yazılan cümle Google Gemini servisine gider. Ücretsiz katmanda Google bu veriyi ürün geliştirmede kullanabildiği için kullanıcıya kişisel bilgi yazmaması söylenir.
- Yapay zekâ ödeme kararı vermez; karar kural motorundadır.
- API anahtarı depoda yoktur; sunucu ortam değişkeninde tutulur.
