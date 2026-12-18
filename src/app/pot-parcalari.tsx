import Link from "next/link";
import { AILE, candidates, currentPrice, elenenler, monthName, tiersOf, type Pot, type State } from "../domain/engine.ts";
import { tl } from "../domain/money.ts";
import { aileKatki, gorevDegistir, oranDegistir, potAc, potKapat } from "./actions.ts";
import { Gonder } from "./parts.tsx";

const puan = (n: number) => n.toFixed(1).replace(".", ",");

/** Pot açma: ürün ve bütçe. Eksik bilgi varsa pot açılmaz, hemen altında sorulur. */
export function PotFormu({ state, baslik }: { state: State; baslik: string }) {
  const t = state.taslak;
  return (
    <div className="pot-formu">
      <form action={potAc} key={t?.wish ?? "bos"}>
        <label htmlFor="wish">{baslik}</label>
        <div className="satir">
          <input id="wish" name="wish" required maxLength={300} defaultValue={t?.wish} placeholder="Tost makinesi, 3.000 TL" />
          <Gonder className="birincil" bekleme="Kuruluyor…">Pot aç</Gonder>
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
              <td><b>{o.title}</b>{o.id === pot.pick && <span className="isaret">ajanın seçimi</span>}<small>{o.seller} · {o.perks.join(", ")}</small></td>
              <td>{puan(o.rating)}</td><td>{o.refundable ? "Var" : "Yok"}</td>
              <td>{tl(o.id === pot.pick ? pot.seen! : currentPrice(state, o.id))}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {elenen.length > 0 && (
        <details>
          <summary>Elenen {elenen.length} seçenek ve nedeni</summary>
          <ul className="elenen">{elenen.map(({ offer, neden }) => <li key={offer.id}><span>{offer.title}</span><em>{neden}</em></li>)}</ul>
        </details>
      )}
    </div>
  );
}

/** Ortak pot: kim ne kadar koydu. Ödeme onayı her zaman pot sahibindedir. */
export function Birlikte({ pot }: { pot: Pot }) {
  const pay = (u: string) => (pot.ortak ?? []).filter((o) => o.uye === u).reduce((t, o) => t + o.tutar, 0);
  const aile = AILE.reduce((t, u) => t + pay(u), 0);
  return (
    <section className="birlikte">
      <h2>Birlikte biriktir</h2>
      <p className="soluk kucuk">Ailen Paycell transferiyle bu pota para ekleyebilir (demoda temsilî). Ödemeyi yalnızca sen onaylarsın.</p>
      <ul>
        <li><i>S</i><span>Sen</span><b>{tl(Math.max(0, pot.balance - aile))}</b></li>
        {AILE.map((u) => (
          <li key={u}><i>{u[0]}</i><span>{u}</span><b className={pay(u) ? "" : "soluk"}>{pay(u) ? tl(pay(u)) : "henüz yok"}</b>
            <form action={aileKatki}>
              <input type="hidden" name="potId" value={pot.id} /><input type="hidden" name="uye" value={u} /><input type="hidden" name="tutar" value="500" />
              <Gonder className="kucuk-dugme" bekleme="…">+₺500</Gonder>
            </form>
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
        <summary><b>Birikim</b> {pot.mode === "kusurat" ? "Küsurat yukarı yuvarlanır, fark pota gider" : `100 TL’ye kadar harcamanın %${a.percent}’i, 500 TL’ye kadar %${b.percent}’i, üstünün %${c.percent}’i`}</summary>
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
          <Gonder bekleme="Kaydediliyor…">Kaydet</Gonder>
        </form>
      </details>
      <details>
        <summary><b>Ajanın yetkisi</b> En çok {tl(pot.limit)}, {monthName(pot.until)} sonuna kadar</summary>
        <form action={gorevDegistir}>
          {hidden}
          <label>Ne arasın? <textarea name="wish" rows={2} defaultValue={pot.wish} /></label>
          <label>En çok (TL) <input name="limit" defaultValue={pot.limit / 100} inputMode="decimal" /></label>
          <label>Yetki bitişi
            <select name="until" defaultValue={Math.max(pot.until, state.month)}>
              {Array.from({ length: 12 - state.month }, (_, k) => state.month + k).map((m) => <option key={m} value={m}>{monthName(m)}</option>)}
            </select>
          </label>
          <Gonder bekleme="Ajan okuyor…">Kaydet</Gonder>
        </form>
      </details>
      {pot.custom && pot.payment?.status !== "ODENDI" && <form action={potKapat}>{hidden}<Gonder className="metin">Potu kapat</Gonder></form>}
    </section>
  );
}
