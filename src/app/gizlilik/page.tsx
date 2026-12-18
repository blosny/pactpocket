export const metadata = { title: "Gizlilik ve KVKK notu · PactPocket" };

export default function Gizlilik() {
  return (
    <>
      <section className="baslik">
        <h1>Gizlilik ve KVKK notu</h1>
        <p>Bu bir yarışma prototipidir. Kişisel veri toplamak amacımız değil; toplamamak için tasarlandı.</p>
      </section>
      <section className="panel" style={{ marginTop: 16, display: "grid", gap: 16, maxWidth: 820 }}>
        <div>
          <h2 className="kart-baslik">Hangi veri işleniyor?</h2>
          <p>Hesap, üyelik, e-posta, telefon veya kimlik bilgisi istenmez. Demodaki harcamalar, firmalar, fiyatlar ve ödeme temsilidir; gerçek para hareketi yoktur.</p>
        </div>
        <div>
          <h2 className="kart-baslik">Tarayıcında ne saklanır?</h2>
          <p>Demonun sana özel durumunu ayırmak için rastgele bir kimlik içeren, yalnızca bu siteye ait bir çerez (pp_demo) bırakılır; 30 gün geçerlidir. Çerez seni tanımlamaz; reklam veya izleme amacıyla kullanılmaz. Demo durumun (potlar, kayıtlar) sunucuda bu kimlikle geçici olarak tutulur ve "Baştan başla" ile sıfırlanır.</p>
        </div>
        <div>
          <h2 className="kart-baslik">Yapay zekâ servisine ne gider?</h2>
          <p>Pot açarken veya görevi değiştirirken yazdığın cümle ile ajanın karşılaştırdığı temsilî seçenekler Google Gemini servisine gönderilir. Servis ücretsiz katmanda çalıştığı için Google bu içeriği ürünlerini geliştirmek için kullanabilir. Bu yüzden <b>cümlelere kişisel bilgi (ad, telefon, adres, kart numarası, TC kimlik no) yazma</b>. Yapay zekâ yalnızca cümleyi okur ve gerekçeyi yazar; ödeme kararını kural motoru verir.</p>
        </div>
        <div>
          <h2 className="kart-baslik">Sorun olursa</h2>
          <p>Verini silmek için üst menüdeki "Baştan başla"ya bas. Başka bir talebin varsa proje sahibine ulaş.</p>
        </div>
      </section>
    </>
  );
}
