# PactPocket

**Hedefin için biriktir, ajan hazırlasın, ödemeyi sen onayla.**

PactPocket, Paycell içinde çalışacak şekilde tasarlanan bir özelliğin web demosudur.

> Bu bir prototiptir. Ödeme, firmalar ve fiyatlar temsilidir; gerçek para hareketi ve gerçek Paycell entegrasyonu yoktur.

![Ana sayfa](docs/ana-sayfa.png)

## Nasıl çalışır?

```mermaid
flowchart LR
    A[Pot aç] --> B[Biriktir]
    B --> C[Ajana görev ver]
    C --> D[Ajan seçenek sunar]
    D --> E{Onayla ve öde}
    E --> F{Kural motoru}
    F -->|İzin| G[Sahte Paycell ödemesi]
    F -->|Yeniden sor| D
    F -->|Red| H[Para çekilmez]
    G --> I{Teslim edildi mi?}
    I -->|Evet| J[Tamamlandı]
    I -->|Sorun var| K[İade pota döner]
```

## Ekranlar

### Potlar
![Potlar](docs/potlar.png)

### Ajanın seçenekleri, ödeme ve pot hareketleri
![Pot sayfası](docs/pot-odeme.png)

### Fiyat değişirse para çekilmez
![Fiyat artınca yeniden onay](docs/fiyat-artti.png)

### Her karar nedeniyle birlikte kaydedilir
![Hareketler](docs/hareketler.png)

## Mimari

```mermaid
flowchart TB
    U[Tarayıcı] --> N[Next.js sayfaları ve sunucu eylemleri]
    N --> S[Pot ve birikim servisi]
    S --> A[Ajan arayüzü]
    S --> R[Kural motoru]
    S --> P[Ödeme sağlayıcı arayüzü]
    A --> C[(Temsili katalog)]
    P --> F[Sahte Paycell]
    S --> D[(SQLite)]
```

## Para kararı kimde?

Ajanın ödeme aracı yoktur. Önerdiği her seçenek sunucuda yeniden kontrol edilir ve ödeme kararını model değil, düz kod verir.

```mermaid
sequenceDiagram
    participant K as Kullanıcı
    participant A as Ajan
    participant M as Kural motoru
    participant P as Sahte Paycell
    K->>A: Yer, tarih, bütçe
    A-->>K: En fazla 3 seçenek ve gerekçesi
    K->>M: Gördüğüm fiyatı onaylıyorum
    M->>M: Görev, bütçe, süre, fiyat, bakiye
    alt Hepsi uygun
        M->>P: Ödeme (tekrar anahtarıyla)
        P-->>K: Ödendi
    else Fiyat arttı
        M-->>K: Yeni fiyatla yeniden onay iste
    else Kurala uymuyor
        M-->>K: Reddet ve nedenini söyle
    end
```

| Durum | Sonuç |
|---|---|
| Görev dışı yer veya tarih, bütçe üstü, pot yetersiz | Red |
| Onay yok, onayın süresi dolmuş, fiyat artmış | Yeniden sor |
| Aynı ödeme ikinci kez gönderilmiş | Para çekilmez |
| Hepsi uygun | İzin |

## Çalıştırma

Node.js 24 veya üstü gerekir.

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # kural motoru ve akış testleri
```

Veriler `data/demo.db` dosyasında tutulur. Potlar sayfasındaki "Demoyu sıfırla" düğmesi başlangıç durumuna döner.

## Şu anki durum

| Parça | Durum |
|---|---|
| Pot, küsurat ve yüzde birikimi | Çalışıyor (harcamalar elle girilen örneklerdir) |
| Kural motoru, onay, iade, işlem kaydı | Çalışıyor, testli |
| Alışveriş ajanı | **Kural tabanlı demo ajanı.** Yapay zekâ modeli henüz bağlanmadı |
| Ödeme | Sahte sağlayıcı |
| Katalog | Yalnızca temsili uçuşlar |
| Kullanıcı girişi | Yok; tek demo kullanıcısı |
