import Link from "next/link";

export const metadata = { title: "Gizlilik ve KVKK notu · PactPocket" };

export default function Gizlilik() {
  return (
    <main>
      <div className="sayfa">
        <Link href="/" className="geri">‹ Demoya dön</Link>
        <h1>Gizlilik ve KVKK notu</h1>
        <p className="soluk">Bu bir yarışma prototipidir. Kişisel veri toplamak amacımız değil; toplamamak için tasarlandı.</p>
        <div>
          <h2>Hangi veri işleniyor?</h2>
          <p>Hesap, üyelik, e-posta, telefon veya kimlik bilgisi istenmez. Demodaki harcamalar, firmalar, fiyatlar ve ödeme temsilidir; gerçek para hareketi yoktur.</p>
        </div>
        <div>
          <h2>Tarayıcında ne saklanır?</h2>
          <p>Demo durumun (potların, yazdığın cümleler ve kayıtlar) yalnızca bu siteye ait çerezlerde (pp_demo0, pp_demo1, pp_demo2) kendi tarayıcında tutulur; son işleminden 30 gün sonra silinir. Sunucu bu bilgiyi yalnızca isteğini işlerken okur, veritabanına veya dosyaya kaydetmez. Çerezler reklam veya izleme amacıyla kullanılmaz ve "Baştan başla" ile sıfırlanır.</p>
        </div>
        <div>
          <h2>Yapay zeka servisine ne gider?</h2>
          <p>Pot açarken veya görevi değiştirirken yazdığın cümle ile ajanın karşılaştırdığı temsili seçenekler Google Gemini servisine gönderilir. Servis ücretsiz katmanda çalıştığı için Google bu içeriği ürünlerini geliştirmek için kullanabilir. Bu yüzden <b>cümlelere kişisel bilgi (ad, telefon, adres, kart numarası, TC kimlik no) yazma</b>. Yapay zeka yalnızca cümleyi okur ve gerekçeyi yazar; ödeme kararını kural motoru verir.</p>
        </div>
        <div>
          <h2>Harcama analizi</h2>
          <p>Demoda harcama analizi açık gelir; önerilerin altındaki "Analizi kapat" ile istediğin an kapatabilirsin. Demoda yalnızca temsili harcamalar kullanılır; analiz kural tabanlıdır, harcama verisi yapay zeka servisine gönderilmez. Sağlık harcamasından hiçbir çıkarım yapılmaz; yalnızca birikim payı ayrılır. Takı gibi bir harcamadan ise kendiliğinden yaşam olayı varsayılmaz; yalnızca sana soru sorulur, evet dersen öneriler buna göre değişir, hayır dersen bir daha sorulmaz. İki kararı da sonradan geri alabilirsin.</p>
        </div>
        <div>
          <h2>Sorun olursa</h2>
          <p>Verini silmek için demoya dönüp üstteki "Baştan başla"ya bas. Başka bir talebin varsa <a href="https://github.com/blosny/pactpocket/issues">GitHub sayfasından</a> yazabilirsin; oraya yazdıkların herkese açıktır.</p>
        </div>
      </div>
    </main>
  );
}
