import { notFound } from "next/navigation";
import { demoAgent } from "../../../domain/agent.ts";
import { DESTINATIONS } from "../../../domain/catalog.ts";
import { tl } from "../../../domain/money.ts";
import { service } from "../../../server/instance.ts";
import { fiyatArtir, gorevVer, harcamaYap, iadeIste, onaylaOde, paraEkle, teslimOnayla } from "../../actions.ts";
import { Ilerleme, Mesaj, type Arama } from "../../parts.tsx";

export const dynamic = "force-dynamic";

const tarih = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString("tr-TR", { day: "numeric", month: "long" });
const durum = { ODENDI: "Ödendi", TESLIM: "Teslim alındı", IADE: "İade edildi" } as const;

export default async function PotSayfasi({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Arama;
}) {
  const { id } = await params;
  const { tur, mesaj } = await searchParams;
  const s = service();
  const pot = s.getPot(id);
  if (!pot) notFound();
  const task = s.getTask(id);
  const proposals = s.getProposals(id);
  const payments = s.getPayments(id);
  const paid = new Set(payments.map((p) => p.proposalId));
  const hidden = <input type="hidden" name="potId" value={id} />;

  return (
    <>
      <h1>{pot.name}</h1>
      <Mesaj tur={tur} mesaj={mesaj} />
      <div className="izgara iki">
        <section>
          <article className="kart">
            <h2>Birikim</h2>
            <Ilerleme pot={pot} />
            <form action={paraEkle} className="satir">
              {hidden}
              <label>Elle ekle (TL) <input name="amount" required inputMode="decimal" placeholder="250" /></label>
              <button>Ekle</button>
            </form>
            <form action={harcamaYap} className="satir">
              {hidden}
              <label>Örnek harcama (TL) <input name="amount" required inputMode="decimal" placeholder="187,50" /></label>
              <button className="ikincil">Harca</button>
            </form>
            <p className="not">
              Kural: {pot.roundStep ? `küsurat ${tl(pot.roundStep)} üstüne` : "küsurat kapalı"}, harcamanın %{pot.percent}&apos;i.
            </p>
          </article>

          <form action={gorevVer} className="kart">
            {hidden}
            <h2>Ajana görev ver</h2>
            <label>
              Nereye?
              <select name="destination" defaultValue={task?.destination}>
                {DESTINATIONS.map((d) => <option key={d}>{d}</option>)}
              </select>
            </label>
            <div className="satir">
              <label>En erken <input type="date" name="dateFrom" required defaultValue={task?.dateFrom ?? "2027-06-21"} /></label>
              <label>En geç <input type="date" name="dateTo" required defaultValue={task?.dateTo ?? "2027-06-24"} /></label>
            </div>
            <label>En fazla (TL) <input name="maxPrice" required inputMode="decimal" defaultValue={task ? task.maxPrice / 100 : 5000} /></label>
            <button>Seçenekleri hazırlat</button>
            <p className="not">{demoAgent.name}. Ajanın ödeme yetkisi yok.</p>
          </form>
        </section>

        <section>
          <h2>Ajanın sunduğu seçenekler</h2>
          {!task && <p className="bos">Henüz görev vermedin.</p>}
          {task && proposals.length === 0 && <p className="bos">Tarih ve bütçene uyan seçenek bulunamadı.</p>}
          {proposals.map((p) => (
            <article key={p.id} className="kart secenek">
              <div>
                <h3>{p.offer.title}</h3>
                <p>{p.offer.provider} · {tarih(p.offer.date)} · {p.offer.refundable ? "İade edilebilir" : "İade edilemez"}</p>
                <p className="not">{p.reason}</p>
              </div>
              <p className="fiyat">{tl(p.priceSeen)}</p>
              <div className="eylemler">
                <form action={onaylaOde}>
                  {hidden}
                  <input type="hidden" name="proposalId" value={p.id} />
                  <input type="hidden" name="seenPrice" value={p.priceSeen} />
                  <button>{paid.has(p.id) ? "Aynı ödemeyi tekrar gönder (demo)" : "Onayla ve öde"}</button>
                </form>
                {!paid.has(p.id) && (
                  <form action={fiyatArtir}>
                    {hidden}
                    <input type="hidden" name="offerId" value={p.offer.id} />
                    <button className="ikincil">Fiyatı artır (demo)</button>
                  </form>
                )}
              </div>
            </article>
          ))}

          {payments.length > 0 && <h2>Ödemeler</h2>}
          {payments.map((p) => (
            <article key={p.id} className="kart">
              <h3>{p.title}</h3>
              <p>{tl(p.amount)} · {durum[p.status]} · {p.ref}</p>
              {p.status === "ODENDI" && (
                <div className="eylemler">
                  <form action={teslimOnayla}>
                    {hidden}
                    <input type="hidden" name="paymentId" value={p.id} />
                    <button>Biletim geldi</button>
                  </form>
                  <form action={iadeIste}>
                    {hidden}
                    <input type="hidden" name="paymentId" value={p.id} />
                    <button className="ikincil">Sorun var, iade iste</button>
                  </form>
                </div>
              )}
            </article>
          ))}

          <h2>Pot hareketleri</h2>
          <table>
            <tbody>
              {s.entries(id).slice(0, 8).map((e, i) => (
                <tr key={i}>
                  <td>{e.note}</td>
                  <td className={e.amount < 0 ? "eksi" : "arti"}>{e.amount > 0 ? "+" : ""}{tl(e.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </>
  );
}
