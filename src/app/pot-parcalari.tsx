import Link from "next/link";
import { AILE, EN_COK_POT, candidates, currentPrice, dolus, doluMu, elenenler, gecikme, monthName, tiersOf, type Pot, type State } from "../domain/engine.ts";
import { tl } from "../domain/money.ts";
import { aileKatki, aylikKarar, gorevDegistir, oranDegistir, potAc, potKapat, urunSec } from "./actions.ts";
import { Gonder, IkiAdim } from "./parts.tsx";

const puan = (n: number) => n.toFixed(1).replace(".", ",");

/** Pot açma: ürün ve bütçe. Eksik bilgi varsa pot açılmaz, hemen altında sorulur. */
export function PotFormu({ state, baslik }: { state: State; baslik: string }) {
  const t = state.taslak;
  if (state.pots.length >= EN_COK_POT) {
    return <p className="soluk">{EN_COK_POT} potun hepsi açık. Yenisini açmak için bir potun sayfasındaki “Potu kapat”ı kullan.</p>;
  }
  return (
    <div className="pot-formu">
      <form action={potAc} key={t?.wish ?? "bos"}>
        <label htmlFor="wish">{baslik}</label>
        <div className="satir">
          <input id="wish" name="wish" required maxLength={300} defaultValue={t?.wish} placeholder="Tost makinesi, 3.000 TL" />
          <Gonder bekleme="Kuruluyor…">Pot aç</Gonder>
        </div>
      </form>
      {t && !t.ad && (
        <div className="soru red" role="alert">
          <b>“{t.wish}” demo kataloğunda yok, pot açılmadı.</b>
          <p>Deneyebileceklerin: tatil (Kapadokya, İzmir, Antalya), kulaklık, telefon, bisiklet, tasarım programı, mutfak robotu, tost makinesi, hava fritözü, kahve makinesi, blender.</p>
        </div>
      )}
      {t?.ad && (
        <div className="soru" role="alert">
          <b>{t.ad} için bütçen ne kadar?</b>
          {t.uyari && <p className="kirmizi">{t.uyari}</p>}
          <p>Katalogda {tl(t.enAz!)} ile {tl(t.enCok!)} arasında. Ajan senin yazdığın tutarı aşamaz.</p>
          <div className="dugmeler">
            {t.oneriler!.map((n) => (
              <form key={n} action={potAc}>
                <input type="hidden" name="wish" value={t.wish} /><input type="hidden" name="butce" value={n / 100} />
                <Gonder bekleme="Kuruluyor…">{tl(n)}</Gonder>
              </form>
            ))}
          </div>
          <form action={potAc} className="satir">
            <input type="hidden" name="wish" value={t.wish} />
            <input name="butce" required inputMode="decimal" aria-label="Bütçe (TL)" placeholder="Başka tutar (TL)" />
            <Gonder className="birincil" bekleme="Kuruluyor…">Pot aç</Gonder>
          </form>
        </div>
      )}
      <p className="not">Kişisel bilgi yazma. <Link href="/gizlilik">Gizlilik notu</Link></p>
    </div>
  );
}

/** Düzenli aktarım sorusu: cevap gelmeden hesaptan düzenli para çıkmaz. */
export function AylikSoru({ state, pot }: { state: State; pot: Pot }) {
  const oneri = pot.aylikOneri!;
  return (
    <section className="soru aylik" aria-label={`${pot.name}: düzenli aktarım`}>
      <b>{pot.name} için her ay {tl(oneri)} da aktarayım mı?</b>
      <p>Evet dersen pot {dolus(state, pot, oneri)}. Hayır dersen yalnızca harcadıkça birikir; pot {dolus(state, pot, 0)}.</p>
      <div className="dugmeler">
        {([["evet", "Evet, aktar"], ["hayir", "Hayır, harcadıkça"]] as const).map(([karar, ad]) => (
          <form key={karar} action={aylikKarar}>
            <input type="hidden" name="potId" value={pot.id} /><input type="hidden" name="karar" value={karar} />
            <Gonder className={karar === "evet" ? "birincil" : undefined} bekleme="Kaydediliyor…">{ad}</Gonder>
          </form>
        ))}
      </div>
    </section>
  );
}

/** Para uçuşa veya yetki bitişine yetişmeyecekse uyarır, yetişecek tutarı tek tıkla önerir. */
export function Gecikme({ state, pot }: { state: State; pot: Pot }) {
  const g = gecikme(state, pot);
  if (!g) return null;
  return (
    <div className="bekle gecikme">
      <p><b>Yetişmeyebilir.</b> {g.metin}</p>
      {g.aylik !== undefined && (
        <form action={aylikKarar}>
          <input type="hidden" name="potId" value={pot.id} /><input type="hidden" name="karar" value="evet" />
          <Gonder bekleme="Kaydediliyor…">Aylık aktarımı {tl(g.aylik)} yap</Gonder>
        </form>
      )}
    </div>
  );
}

export function Elenenler({ state, pot }: { state: State; pot: Pot }) {
  const elenen = elenenler(state, pot);
  if (!elenen.length) return null;
  return (
    <details>
      <summary>Elenen {elenen.length} seçenek ve nedeni</summary>
      <ul className="elenen">{elenen.map(({ offer, neden }) => <li key={offer.id}><span>{offer.title}</span><em>{neden}</em></li>)}</ul>
    </details>
  );
}

/** Ajanın elemeden geçirdiği seçenekler, yan yana karşılaştırılabilir. */
export function Kalanlar({ state, pot }: { state: State; pot: Pot }) {
  const kalan = candidates(state, pot);
  const elenen = elenenler(state, pot);
  return (
    <div className="kalanlar">
      <p className="ozet">Ajan <b>{pot.scanned}</b> seçeneğe baktı, <b className="kirmizi">{elenen.length}</b> tanesini eledi, <b className="yesil">{kalan.length}</b> tanesi kaldı:</p>
      <table>
        <thead><tr><th>Seçenek</th><th>Puan</th><th>İade</th><th>Fiyat</th></tr></thead>
        <tbody>
          {kalan.map((o) => (
            <tr key={o.id} className={o.id === pot.pick ? "secili" : ""}>
              <td><b>{o.title}</b>{o.id === pot.pick && <span className="isaret">{pot.secim === o.id ? "senin seçimin" : "ajanın seçimi"}</span>}
                <small>{o.seller} · {o.perks.join(", ")}<span className="yalniz-mobil"> · {o.refundable ? "iade var" : "iade yok"}</span></small>
                {o.id !== pot.pick && (
                  <form action={urunSec}>
                    <input type="hidden" name="potId" value={pot.id} /><input type="hidden" name="offerId" value={o.id} />
                    <Gonder className="bunu-sec" bekleme="Seçiliyor…" ad={`Bunu seç: ${o.title}`}>Bunu seç</Gonder>
                  </form>
                )}
              </td>
              <td>{puan(o.rating)}</td><td>{o.refundable ? "Var" : "Yok"}</td>
              <td>{tl(o.id === pot.pick ? pot.seen! : currentPrice(state, o.id))}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {pot.secim && pot.secim === pot.pick && (
        <form action={urunSec}><input type="hidden" name="potId" value={pot.id} /><Gonder className="metin">Seçimi yeniden ajana bırak</Gonder></form>
      )}
      <Elenenler state={state} pot={pot} />
    </div>
  );
}

/** Ortak pot: kim ne kadar koydu. Ödeme onayı her zaman pot sahibindedir. */
export function Birlikte({ pot }: { pot: Pot }) {
  const dolu = doluMu(pot);
  const pay = (u: string) => (pot.ortak ?? []).filter((o) => o.uye === u).reduce((t, o) => t + o.tutar, 0);
  const aile = AILE.reduce((t, u) => t + pay(u), 0);
  return (
    <section className="birlikte">
      <h2>Birlikte biriktir</h2>
      <p className="soluk kucuk">{dolu ? "Pot doldu; yeni para eklenmez." : "Ailen Paycell transferiyle bu pota para ekleyebilir (demoda temsili). Ödemeyi yalnızca sen onaylarsın."}</p>
      <ul>
        <li><i>S</i><span>Sen</span><b>{tl(Math.max(0, pot.balance - aile))}</b></li>
        {AILE.map((u) => (
          <li key={u}><i>{u[0]}</i><span>{u}</span><b className={pay(u) ? "" : "soluk"}>{pay(u) ? tl(pay(u)) : "henüz yok"}</b>
            {!dolu && <form action={aileKatki}>
              <input type="hidden" name="potId" value={pot.id} /><input type="hidden" name="uye" value={u} /><input type="hidden" name="tutar" value="500" />
              <Gonder className="kucuk-dugme" bekleme="…" ad={`${u}: 500 TL ekle`}>+₺500</Gonder>
            </form>}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Potun kuralları kapalıyken de tek satırda okunur; değiştirmek için açılır. */
export function Ayarlar({ state, pot }: { state: State; pot: Pot }) {
  const hidden = <input type="hidden" name="potId" value={pot.id} />;
  const [a, b, c] = tiersOf(pot);
  return (
    <section className="ayarlar">
      <h2>Kurallar</h2>
      <details>
        <summary><b>Birikim</b> {pot.mode === "kusurat" ? "Harcamaların küsuratı" : `Harcamanın 100 TL’ye kadar %${a.percent}, 500 TL’ye kadar %${b.percent}, üstünde %${c.percent} payı`} + ayda {tl(pot.monthly)}</summary>
        <form action={oranDegistir} className="oranlar">
          {hidden}
          <label>Yöntem
            <select name="mode" defaultValue={pot.mode ?? "oran"}>
              <option value="oran">Harcama aralığına göre oran</option>
              <option value="kusurat">Küsuratı yukarı yuvarla</option>
            </select>
          </label>
          <label>0–100 TL harcamada % <input name="p1" defaultValue={a.percent} inputMode="decimal" /></label>
          <label>100–500 TL harcamada % <input name="p2" defaultValue={b.percent} inputMode="decimal" /></label>
          <label>500 TL üstü harcamada % <input name="p3" defaultValue={c.percent} inputMode="decimal" /></label>
          <label>Her ay düzenli aktarım (TL) <input name="aylik" defaultValue={pot.monthly / 100} inputMode="decimal" /></label>
          <Gonder bekleme="Kaydediliyor…">Birikimi kaydet</Gonder>
        </form>
      </details>
      <details>
        <summary><b>Ajanın yetkisi</b> En çok {tl(pot.limit)}, {monthName(pot.until)} sonuna kadar</summary>
        <form action={gorevDegistir}>
          {hidden}
          <label>Ne arasın? <textarea name="wish" rows={2} defaultValue={pot.wish} /></label>
          <p className="not">Ajan yalnızca başlığın altındaki “Aradığı” satırında yazanlara bakabilir. Orada görünmeyen isteğin aramayı etkilemez.</p>
          <label>En çok (TL) <input name="limit" defaultValue={pot.limit / 100} inputMode="decimal" /></label>
          <label>Yetki bitişi
            <select name="until" defaultValue={Math.max(pot.until, state.month)}>
              {Array.from({ length: 12 - state.month }, (_, k) => state.month + k).map((m) => <option key={m} value={m}>{monthName(m)}</option>)}
            </select>
          </label>
          <Gonder bekleme="Ajan okuyor…">Yetkiyi kaydet</Gonder>
        </form>
      </details>
      {pot.payment?.status !== "ODENDI" && <form action={potKapat}>{hidden}<IkiAdim soru={`Evet, kapat. ${tl(pot.balance)} bakiyeme dönsün`}>Potu kapat</IkiAdim></form>}
    </section>
  );
}
