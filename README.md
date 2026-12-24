# PactPocket

**Sen harcarken biriksin, ajanın fiyatı kollasın, ödemeyi sen onayla.**

### [▶ Canlı demoyu aç: pactpocket-l9g9.vercel.app](https://pactpocket-l9g9.vercel.app/)

Kurulum ve üyelik gerekmez. **Rehberle gez** düğmesi bütün akışı 9 kısa adımda gösterir.

PactPocket, Paycell içinde çalışacak şekilde tasarlanan bir özelliğin web demosudur. Her hedefin ayrı bir potu ve o pota bağlı bir alışveriş ajanı vardır.

> Bu bir prototiptir. Harcamalar, ödeme, firmalar ve fiyatlar temsilidir; gerçek para hareketi ve gerçek Paycell entegrasyonu yoktur. Canlı demoda veriler geçicidir, potların bir süre sonra silinebilir.

[![Açılış ekranı](docs/giris.png)](https://pactpocket-l9g9.vercel.app/)

## Ekranlar

### 1. Potunu aç

Ne istediğini yazman yeterli: "Tost makinesi, 3.000 TL". Bütçe yazmazsan sistem kendisi belirlemez, katalogdaki fiyat aralığını gösterip sorar. Katalogda olmayan bir ürün yazarsan pot açılmaz ve neleri deneyebileceğin listelenir.

![Bütçe yazılmadığında fiyat aralığını gösterip soran pot formu](docs/butce.png)

Katalogda uçuş, kulaklık, telefon, bisiklet, tasarım programı üyeliği ve mutfak aletleri (robot, tost makinesi, hava fritözü, kahve makinesi, blender) var.

### 2. Harcadıkça biriksin

"1 ay ilerlet" örnek bir aylık hesap hareketi getirir. Her harcamadan, düştüğü tutar aralığına göre belirlediğin oran (örn. 0–100 TL %10) potlara ayrılır; listede hangi harcamadan ne kadar gittiği görünür. İstersen oran yerine küsuratı yukarı yuvarlamayı seçebilirsin. Her potun ayrıca aylık düzenli aktarımı vardır; pot açılırken söylenir, pot sayfasından değişir. Pot dolunca birikim durur.

![Potlar, harcama listesi ve harcamalardan çıkan öneriler](docs/harcamalar.png)

**Harcamaya göre öneri (kapatılabilir):** öneriye yol açan satır listede işaretlenir (yemek siparişi → hava fritözü potu gibi). Zaten potu olan ürün önerilmez, onaysız pot açılmaz. Kuyumcu gibi özel hayata işaret edebilecek bir harcamada varsayım yapılmaz, **soru sorulur**: "Evlilik hazırlığın mı var?" Evet dersen hazırlık listesi açılır, hayır dersen bir daha sorulmaz; iki karar da geri alınabilir. Sağlık harcamalarından hiçbir çıkarım yapılmaz. Analiz yalnızca kuralla çalışır; harcama verisi yapay zekâ servisine gönderilmez.

**Evlilik hazırlığı listesi:** bütün kalemler bütçesi ve aylık tutarıyla tek yerde durur, potu açılan işaretlenir. Düğün ayı seçilirse aylık tutarlar o aya yetişecek şekilde hesaplanır. Hiçbir pot kendiliğinden açılmaz.

![Evlilik hazırlığı listesi: kalemler, düğün ayı ve aylık tutarlar](docs/evlilik.png)

### 3. Ajanın seçimini gör, sen onayla

Pot sayfasında ajanın seçimi ve gerekçesi, **kalan seçenekler yan yana**, elenenler ve nedenleri bulunur. Sağ tarafta ortak pot, fiyat geçmişi ve potun kuralları durur.

![Pot sayfası: ajanın seçimi, kalan seçenekler, birlikte biriktirme ve fiyat geçmişi](docs/pot.png)

- **Son seçim senin:** kalan seçeneklerden birini "Bunu seç" ile kendin seçebilirsin; ajan artık onu izler. "Aradığı" satırı, cümlenden hangi ölçütlerin anlaşıldığını gösterir.
- **Birlikte biriktir:** ailen Paycell transferiyle pota para ekleyebilir (demoda temsilî). Kimin ne kadar koyduğu görünür; ödemeyi yalnızca pot sahibi onaylar.
- **"Şimdi almamanı öneririm":** fiyat son 6 ayın en düşüğünün belirgin üstündeyse ajan beklemeyi önerir; karar yine kullanıcıdadır.
- **Tasarruf göstergesi:** ödenen fiyat ile son 6 ayın en yüksek fiyatı arasındaki fark (kâr değil, ödenmeyen para).
- **Yetki:** her ajanın bir tutar sınırı ve süresi vardır. Süre dolunca ajan aramayı bırakır ve ödeme reddedilir; "Yetkiyi 3 ay uzat" ile yenilenir.

### 4. Fiyat değişirse para çekilmez

Onay, ekranda gördüğün fiyata verilir. Satıcı o sırada fiyatı artırırsa ödeme durur ve yeni fiyat yeniden sorulur. Pot sayfasındaki "Demo: satıcı fiyatı artırsın" ile denenebilir.

![Fiyat arttığı için ödeme durur ve yeni fiyatla yeniden onay istenir](docs/fiyat.png)

Ödemeden sonra "Geldi, sorun yok" ile teslim onaylanır veya iade istenir; iade parayı aynı pota döndürür ve ajan o ürünü yeniden önermez.

### 5. Her karar kayıt altında

Ajan günlüğü kayıtları aya göre gruplar ve türüne göre renklendirir: ajan, para, güvenlik, kullanıcı. "Kuralları dene" bölümü başka potun parasıyla ve sınırın üstünde ödemeyi dener; ikisi de kural motorunda durur.

![Ajan günlüğü: başka potun parasını kullanma denemesi engellendi](docs/gunluk.png)

### Telefonda

<table>
  <tr>
    <td><img src="docs/mobil-potlar.png" alt="Telefonda Potlarım ekranı" width="250"></td>
    <td><img src="docs/mobil-pot.png" alt="Telefonda pot sayfası" width="250"></td>
    <td><img src="docs/mobil-gunluk.png" alt="Telefonda ajan günlüğü" width="250"></td>
  </tr>
</table>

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

Modele yalnızca pottaki istek cümlesi ve temsili katalog gider; bakiye, ad veya ödeme bilgisi gitmez. Yapay zekânın yazdığı gerekçe ekranda böyle etiketlenir; anahtar yoksa veya fiyat sonradan değiştiyse kural tabanlı gerekçe gösterilir.

## Mimari

```mermaid
flowchart TB
    U[Tarayıcı] --> N[Next.js sayfaları ve sunucu eylemleri]
    N --> E[Motor: potlar, aylar, ajan elemesi, ödeme kuralları]
    N --> G[Gemini istemcisi]
    E --> C[(Temsili katalog)]
    N --> D[(Ziyaretçi başına JSON durumu)]
```

## Kendi bilgisayarında çalıştırma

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
| İnternette yayın | [Vercel'de yayında](https://pactpocket-l9g9.vercel.app/) (demo durumu geçici) |
| KVKK / gizlilik | Hesap ve kişisel veri istenmez; yalnızca rastgele kimlikli demo çerezi tutulur. Sitede [`/gizlilik`](https://pactpocket-l9g9.vercel.app/gizlilik) sayfası ve form altında uyarı var |

## Gizlilik ve KVKK

- Hesap, e-posta, telefon veya kimlik bilgisi istenmez; demo verileri temsilidir.
- Tarayıcıda yalnızca rastgele kimlikli `pp_demo` çerezi (30 gün) bulunur; reklam veya izleme için kullanılmaz. Demo durumu sunucuda bu kimlikle geçici tutulur, "Baştan başla" ile silinir.
- Pot açarken yazılan cümle Google Gemini servisine gider. Ücretsiz katmanda Google bu veriyi ürün geliştirmede kullanabildiği için kullanıcıya kişisel bilgi yazmaması söylenir.
- Yapay zekâ ödeme kararı vermez; karar kural motorundadır.
- API anahtarı depoda yoktur; sunucu ortam değişkeninde tutulur.
