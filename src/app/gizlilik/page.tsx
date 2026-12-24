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
          <p>Demonun sana özel durumunu ayırmak için rastgele bir kimlik içeren, yalnızca bu siteye ait bir çerez (pp_demo) bırakılır; 30 gün geçerlidir. Çerez seni tanımlamaz; reklam veya izleme amacıyla kullanılmaz. Demo durumun (potlar, kayıtlar) sunucuda bu kimlikle geçici olarak tutulur ve "Baştan başla" ile sıfırlanır.</p>
        </div>
        <div>
          <h2>Yapay zekâ servisine ne gider?</h2>
          <p>Pot açarken veya görevi değiştirirken yazdığın cümle ile ajanın karşılaştırdığı temsilî seçenekler Google Gemini servisine gönderilir. Servis ücretsiz katmanda çalıştığı için Google bu içeriği ürünlerini geliştirmek için kullanabilir. Bu yüzden <b>cümlelere kişisel bilgi (ad, telefon, adres, kart numarası, TC kimlik no) yazma</b>. Yapay zekâ yalnızca cümleyi okur ve gerekçeyi yazar; ödeme kararını kural motoru verir.</p>
        </div>
        <div>
          <h2>Harcama analizi</h2>
          <p>Demoda harcama analizi açık gelir; önerilerin altındaki "Analizi kapat" ile istediğin an kapatabilirsin. Demoda yalnızca temsilî harcamalar kullanılır; analiz kural tabanlıdır, harcama verisi yapay zekâ servisine gönderilmez. Sağlık harcamasından hiçbir çıkarım yapılmaz; yalnızca birikim payı ayrılır. Takı gibi bir harcamadan ise kendiliğinden yaşam olayı varsayılmaz; yalnızca sana soru sorulur, evet dersen öneriler buna göre değişir, hayır dersen bir daha sorulmaz. İki kararı da sonradan geri alabilirsin.</p>
        </div>
        <div>
          <h2>Sorun olursa</h2>
          <p>Verini silmek için demoya dönüp üstteki "Baştan başla"ya bas. Başka bir talebin varsa <a href="https://github.com/blosny/pactpocket/issues">GitHub sayfasından</a> yazabilirsin; oraya yazdıkların herkese açıktır.</p>
        </div>
      </div>
    </main>
  );
}
