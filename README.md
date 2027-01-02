# PactPocket

**Türkçe** | [English](README.en.md)

**Sen harcarken biriksin, ajanın fiyatı kollasın, ödemeyi sen onayla.**

### [Canlı demoyu aç: pactpocket-l9g9.vercel.app](https://pactpocket-l9g9.vercel.app/)

Kurulum ve üyelik gerekmez. **Rehberle gez** düğmesi bütün akışı 9 kısa adımda gösterir.

[![Açılış ekranı](docs/giris.png)](https://pactpocket-l9g9.vercel.app/)

PactPocket, Paycell içinde çalışacak şekilde tasarlanan bir özelliğin web demosudur. Her hedefin ayrı bir potu ve o pota bağlı bir alışveriş ajanı vardır.

> Bu bir prototiptir. Harcamalar, ödeme, firmalar ve fiyatlar temsilidir; gerçek para hareketi ve gerçek Paycell entegrasyonu yoktur. Potların kendi tarayıcında saklanır; çerezleri silersen onlar da silinir.

## Öne çıkan özellikler

| Özellik | Ne işe yarar? |
|---|---|
| **Cümleyle pot açma** | "Telefon, 20 bini geçmesin" yazman yeter. Bütçeyi sistem uydurmaz, yazmadıysan sorar. |
| **Harcadıkça birikim** | Her harcamadan, senin belirlediğin oran kadar para potlarına ayrılır. |
| **Gerekçesini söyleyen ajan** | Neyi neden seçtiğini, neyi neden elediğini gösterir. Seçimi istersen sen değiştirirsin. |
| **Yetişmeyecekse uyarı** | Para uçuşa veya yetki bitişine yetişmiyorsa söyler, yetişecek aylık tutarı hesaplar. |
| **"Şimdi almamanı öneririm"** | Fiyat yüksekse ajan satmaya çalışmaz, beklemeyi önerir. |
| **Onaysız ödeme yok** | Fiyat değişirse para çekilmez, yeni fiyat yeniden sorulur. |
| **Evlilik hazırlığı listesi** | Kuyumcu harcamasında varsaymaz, sorar. Düğün ayına göre aylık tutarı hesaplar. |
| **Birlikte biriktirme** | Ailen aynı pota para ekler, ödemeyi yalnızca sen onaylarsın. |
| **Ajan günlüğü** | Ajanın, paranın ve kuralların her hareketi kayıt altındadır. |

## Özelliklere yakından bakış

### Ne istediğini yaz, potun açılsın

"3000", "20 bini geçmesin", "sekiz bin lira" veya "2.500,50 TL" gibi günlük yazımlar anlaşılır. Bütçe yazmazsan katalogdaki fiyat aralığı gösterilip sorulur. Katalogda olmayan bir ürün için pot açılmaz, neleri deneyebileceğin listelenir.

![Bütçe yazılmadığında fiyat aralığını gösterip soran pot formu](docs/butce.png)

<sub>Demo kataloğu: uçuş, kulaklık, telefon, bisiklet, tasarım programı üyeliği, mutfak robotu, tost makinesi, hava fritözü, kahve makinesi, blender.</sub>

### Harcadıkça biriksin

"1 ay ilerlet" örnek bir aylık hesap hareketi getirir. Hangi harcamadan potlara ne kadar gittiği satır satır görünür, pot dolunca birikim durur.

![Potlar, harcama listesi ve harcamalardan çıkan öneriler](docs/harcamalar.png)

Harcamalardan pot önerisi de çıkar (yemek siparişi → hava fritözü gibi). Öneriye yol açan satır işaretlenir ve analiz istenirse kapatılır. Sağlık harcamalarından öneri çıkarılmaz.

### Sormadan para çekmesin, geç kalacaksa söylesin

Pot açılınca düzenli aktarım kendiliğinden başlamaz. Tutar önerilir, iki seçeneğin de potu ne zaman dolduracağı yazar, kararı sen verirsin.

<img src="docs/aylik.png" alt="Telefon potu için her ay aktarım yapılsın mı sorusu" width="620">

Bu hızla para yetişmeyecekse ajan uyarır ve yetişecek tutarı hesaplar. Uçuşlarda uçuş ayına, diğer ürünlerde ajanın yetki bitişine bakar.

<img src="docs/yetisme.png" alt="Yetişmeyebilir uyarısı ve önerilen aylık tutar" width="620">

### Ajan arasın, nedenini söylesin

Pot sayfasında ajanın seçimi, gerekçesi, kalan seçenekler ve fiyat geçmişi bir arada durur. "Aradığı" satırı, cümlenden hangi ölçütlerin anlaşıldığını gösterir.

![Pot sayfası: ajanın seçimi, kalan seçenekler, birlikte biriktirme ve fiyat geçmişi](docs/pot.png)

**Son seçim senin.** Elenen her seçeneğin nedeni yazar. Kalanlardan birini "Bunu seç" ile alırsan ajan artık onu izler.

Ajan küçük farklar için seçimini değiştirmez. Değiştirirse önceki seçimini ve nedenini pot sayfasında yazar.

<img src="docs/secenekler.png" alt="Kullanıcının kendi seçtiği uçuş, kalan seçenekler ve elenenlerin nedenleri" width="620">

### Gerekirse "şimdi alma" desin

Bugünkü fiyat, ürünün son 6 aydaki en düşük fiyatından en az %8 yüksekse ajan beklemeyi önerir; değilse fiyatın iyi göründüğünü söyler. Ajan yarının fiyatını bilemez, yalnızca geçmişe bakar. Bu yüzden karar sende kalır.

<img src="docs/bekle.png" alt="Fiyat yüksek olduğu için ajanın beklemeyi önerdiği ekran" width="620">

Ödediğin fiyat, ürünün önceki 6 aydaki ortalama fiyatından düşükse aradaki fark görünür. Bu bir kazanç değil, ödenmeyen paradır.

<img src="docs/tasarruf.png" alt="Ödeme sonrası tasarruf göstergesi" width="620">

### Fiyat değişirse para çekilmez

Onay, ekranda gördüğün fiyata verilir. Satıcı o sırada fiyatı artırırsa ödeme durur ve yeni fiyat yeniden sorulur. Pot sayfasındaki "Demo: satıcı fiyatı artırsın" ile kendin deneyebilirsin.

![Fiyat arttığı için ödeme durur ve yeni fiyatla yeniden onay istenir](docs/fiyat.png)

Ürünle ilgili sorun olursa iade istenir. Para aynı pota döner ve ajan o ürünü yeniden önermez.

### Evlilik hazırlığı

Kuyumcu harcaması görülünce varsayım yapılmaz, **"Evlilik hazırlığın mı var?"** diye sorulur. "Evet" dersen bütün kalemler tek listede açılır, "Hayır" dersen bir daha sorulmaz. İki karar da geri alınabilir.

Düğün ayını seçince aylık tutarlar o aya yetişecek şekilde hesaplanır. Hiçbir pot kendiliğinden açılmaz.

![Evlilik hazırlığı listesi: kalemler, düğün ayı ve aylık tutarlar](docs/evlilik.png)

### Birlikte biriktir, kuralı sen koy

<table>
  <tr>
    <td valign="top" width="50%">
      <b>Aile katkısı</b><br>
      Ailen Paycell transferiyle pota para ekleyebilir (demoda temsili). Kimin ne kadar koyduğu görünür.<br><br>
      <img src="docs/birlikte.png" alt="Ortak potta kimin ne kadar koyduğu">
    </td>
    <td valign="top" width="50%">
      <b>Birikim ve yetki kuralları</b><br>
      Harcama aralığına göre oran ya da küsurat yuvarlama seçilir, aylık aktarım eklenir. Ajanın tutar sınırı ve süresi vardır; süre dolunca ödeme reddedilir.<br><br>
      <img src="docs/kurallar.png" alt="Potun birikim oranları ve ajanın yetki ayarları">
    </td>
  </tr>
</table>

### Her karar kayıt altında

Kayıtlar aya göre gruplanır, türüne göre süzülür: ajan, para, güvenlik, sen. "Kuralları dene" bölümü başka potun parasıyla ve sınırın üstünde ödemeyi dener; ikisi de durdurulur.

![Ajan günlüğü: başka potun parasını kullanma denemesi engellendi](docs/gunluk.png)

### Telefonda da rahat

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
    F -->|İzin| G[Temsili Paycell ödemesi]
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

## Yapay zeka nerede, kural nerede?

Gemini iki iş yapar: kullanıcının cümlesini arama ölçütlerine çevirir ve ölçütleri geçen adaylardan birini fiyat, puan ve özellikleri tartarak seçer. Cevabı kodda denetlenir; garanti gibi bir bilgiyi katalogla çelişecek biçimde yazarsa metni gösterilmez. **Para kararını model değil, düz kod verir**; modelin ödeme aracı yoktur.

```mermaid
sequenceDiagram
    participant K as Kullanıcı
    participant G as Gemini
    participant M as Kural motoru
    participant P as Temsili Paycell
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

Modele yalnızca pottaki istek cümlesi ve temsili katalog gider; bakiye, ad veya ödeme bilgisi gitmez. Yapay zekanın yazdığı gerekçe ekranda böyle etiketlenir; anahtar yoksa veya fiyat sonradan değiştiyse kural tabanlı gerekçe gösterilir.

## Mimari

```mermaid
flowchart TB
    U[Tarayıcı] --> N[Next.js sayfaları ve sunucu eylemleri]
    N --> E[Motor: potlar, aylar, ajan elemesi, ödeme kuralları]
    N --> G[Gemini istemcisi]
    E --> C[(Temsili katalog)]
    N --> D[(Ziyaretçinin çerezinde sıkıştırılmış durum)]
```

## Kendi bilgisayarında çalıştırma

Node.js 24 veya üstü gerekir.

```bash
npm install
npm run dev      # http://localhost:3000
npm test
```

Yapay zeka için (isteğe bağlı): `env.example` dosyasını `.env.local` adıyla kopyalayın, [Google AI Studio](https://aistudio.google.com/apikey) anahtarınızı yazın ve sunucuyu yeniden başlatın. Ücretsiz katmanda gönderilen veriler Google tarafından ürün geliştirmede kullanılabildiği için gerçek kişisel veri yazmayın. Varsayılan model `gemini-3.5-flash-lite`; meşgul veya kotası dolmuşsa sıradaki hafif model denenir. `GEMINI_MODEL` ile başka model öne alınabilir.

## Şu anki durum

| Parça | Durum |
|---|---|
| Potlar, cümleyle pot açma, birikim, hedef tahmini | Çalışıyor (harcamalar temsili) |
| Fiyat geçmişi, rehberli gezinti, harcama analizi, öneri ve evlilik listesi | Çalışıyor (fiyatlar temsili) |
| Ajan elemesi, fiyat takibi, onay, iade, sınırlar | Çalışıyor, testli |
| Gemini bağlantısı | Çalışıyor; gerçek anahtarla denendi |
| Ödeme ve katalog | Temsili sağlayıcı ve ürünler |
| Kullanıcı girişi | Yok; her ziyaretçinin demo durumu kendi çerezinde |
| İnternette yayın | [Vercel'de yayında](https://pactpocket-l9g9.vercel.app/) (demo durumu tarayıcıda, 30 gün) |
| KVKK / gizlilik | Hesap ve kişisel veri istenmez; demo durumu yalnızca ziyaretçinin çerezinde tutulur. Sitede [`/gizlilik`](https://pactpocket-l9g9.vercel.app/gizlilik) sayfası ve form altında uyarı var |

## Gizlilik ve KVKK

- Hesap, e-posta, telefon veya kimlik bilgisi istenmez; demo verileri temsilidir.
- Demo durumu ziyaretçinin kendi tarayıcısında, `pp_demo0`–`pp_demo2` çerezlerinde sıkıştırılmış tutulur (30 gün); reklam veya izleme için kullanılmaz. Sunucu durumu kaydetmez, "Baştan başla" ile sıfırlanır.
- Pot açarken yazılan cümle Google Gemini servisine gider. Ücretsiz katmanda Google bu veriyi ürün geliştirmede kullanabildiği için kullanıcıya kişisel bilgi yazmaması söylenir.
- Yapay zeka ödeme kararı vermez; karar kural motorundadır.
- API anahtarı depoda yoktur; sunucu ortam değişkeninde tutulur.
