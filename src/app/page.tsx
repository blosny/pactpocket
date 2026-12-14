import Link from "next/link";

const adimlar = [
  ["1. Biriktir", "Bir hedef için pot aç. Elle ekle ya da küsurat ve yüzde kuralıyla biriksin."],
  ["2. Ajan hazırlasın", "Yeri, tarihi ve bütçeyi söyle. Ajan seçenekleri gerekçesiyle sunsun."],
  ["3. Sen onayla", "Ödeme yalnızca sen onaylarsan ve kurallar izin verirse o pottan yapılır."],
];

export default function Ana() {
  return (
    <>
      <section className="kahraman">
        <h1>Ajan hazırlar, ödemeyi sen onaylarsın.</h1>
        <p>
          PactPocket, Paycell içinde çalışacak şekilde tasarlanan bir özelliğin web demosudur: hedef
          potu, küçük birikimler ve harcama yetkisi olmayan bir alışveriş ajanı.
        </p>
        <Link href="/potlar" className="dugme">Demoyu başlat</Link>
      </section>
      <section className="izgara uc">
        {adimlar.map(([baslik, metin]) => (
          <article key={baslik} className="kart">
            <h2>{baslik}</h2>
            <p>{metin}</p>
          </article>
        ))}
      </section>
    </>
  );
}
