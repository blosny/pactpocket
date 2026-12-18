"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { turAdimi } from "./actions.ts";

// Her adımı kullanıcı kendi hızında ilerletir. Adım gerçek kurallardan geçer.
const ADIMLAR: { metin: string; url: string }[] = [
  { metin: "İki örnek pot kuruldu: tatil ve kulaklık. Her hedefin ayrı parası ve ayrı ajanı var.", url: "/?gezi=1" },
  { metin: "Bir ay geçti. Harcadıkça küsuratlar potlara aktı, ajanlar fiyatları yeniden taradı.", url: "/?gezi=1" },
  { metin: "Bir ay daha. Tatil potu yetti; ajan en uygun uçuşu seçti ve onayını bekliyor.", url: "/?pot=tatil&gezi=1" },
  { metin: "Sağlayıcı fiyatı artırdı. Ekranda hâlâ eski fiyat görünüyor.", url: "/?pot=tatil&gezi=1" },
  { metin: "Eski fiyatla onayladın: para çekilmedi, yeni fiyatla yeniden soruldu.", url: "/?pot=tatil&gezi=1" },
  { metin: "Yeni fiyatı onayladın. Ödeme yalnızca tatil potundan yapıldı.", url: "/?pot=tatil&gezi=1" },
  { metin: "Sorun çıktı, iade istedin. Para aynı pota döndü.", url: "/?pot=tatil&gezi=1" },
  { metin: "Ajan başka potun parasına uzandı; güvenlik kontrolü durdurdu. Son söz hep sende.", url: "/?sekme=gunluk&gezi=1" },
];

export function Gezinti({ baslat, varsayilan }: { baslat: boolean; varsayilan: { baslik: string; metin: string } }) {
  const [adim, setAdim] = useState<number | null>(null);
  const [bekle, basla] = useTransition();
  const router = useRouter();
  const calisti = useRef(false);

  async function git(i: number) {
    await turAdimi(i);
    setAdim(i);
    router.push(ADIMLAR[i].url);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  useEffect(() => {
    if (baslat && !calisti.current) {
      calisti.current = true;
      basla(() => git(0));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baslat]);

  const bitir = () => {
    setAdim(null);
    calisti.current = false;
    router.push("/");
  };

  if (adim === null) {
    return (
      <div className="gezi">
        <span className="etiket">Rehber</span>
        <h2>{bekle ? "Hazırlanıyor…" : varsayilan.baslik}</h2>
        <p>{bekle ? "Örnek potlar kuruluyor." : varsayilan.metin}</p>
        <button className="birincil" disabled={bekle} onClick={() => basla(() => git(0))}>Rehberli gezintiyi başlat</button>
        <p className="not">Gezinti örnek verilerle baştan başlar.</p>
      </div>
    );
  }
  const son = adim === ADIMLAR.length - 1;
  return (
    <div className="gezi aktif">
      <span className="etiket">Rehberli gezinti · {adim + 1}/{ADIMLAR.length}</span>
      <h2>{ADIMLAR[adim].metin}</h2>
      <div className="noktalar" aria-hidden>{ADIMLAR.map((_, i) => <i key={i} className={i <= adim ? "dolu" : ""} />)}</div>
      <div className="dugmeler">
        {son ? <button className="birincil" onClick={bitir}>Bitir</button>
          : <button className="birincil" disabled={bekle} onClick={() => basla(() => git(adim + 1))}>{bekle ? "Çalışıyor…" : "İleri ›"}</button>}
        {!son && <button className="metin" onClick={bitir}>Gezintiyi kapat</button>}
      </div>
    </div>
  );
}
