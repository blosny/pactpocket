import { candidates, forecast, history, monthName, offerById, reason, type Pot, type State } from "../domain/engine.ts";
import { tl } from "../domain/money.ts";
import { hasKey, modelName } from "../server/gemini.ts";
import { currentState } from "../server/visitor.ts";
import { FiyatGrafigi } from "./chart.tsx";
import { baskaPot, fiyatArtir, gorevDegistir, iade, ilerlet, onayla, potAc, potKapat, sifirla, sinirAsimi, teslim } from "./actions.ts";
import { Gonder } from "./parts.tsx";
import { Tur } from "./tour.tsx";

export const dynamic = "force-dynamic";

const hazirMi = (p: Pot) => !p.payment && p.pick !== undefined && p.balance >= (p.seen ?? Infinity);

function ipucu(state: State) {
  if (state.pots.some((p) => p.payment?.status === "ODENDI")) return "Ödeme yapıldı. Ürün geldiyse onayla, sorun varsa iade iste.";
  const hazir = state.pots.find(hazirMi);
  if (hazir) return `${hazir.name} ajanı hazır. İncele ve onayla. İstersen önce fiyatı artırıp ne olduğunu gör.`;
  if (state.month === 0) return "“1 ay ilerlet”e bas: harcamalar gelsin, küsuratlar potlara dolsun.";
  return "Potlar doluyor. Bir ay daha ilerlet; ajanlar fiyatları izliyor.";
}

function Kavanoz({ oran, icon }: { oran: number; icon: string }) {
  return (
    <div className="kavanoz" role="img" aria-label={`Yüzde ${oran} dolu`}>
      <div className="sivi" style={{ height: `${oran}%` }} />
      <span className="simge">{icon}</span>
      <b>%{oran}</b>
    </div>
  );
}

function PotKarti({ state, pot }: { state: State; pot: Pot }) {
  const oran = Math.min(100, Math.round((pot.balance / pot.target) * 100));
  const offer = pot.pick ? offerById(pot.pick) : undefined;
  const paid = pot.payment ? offerById(pot.payment.offerId) : undefined;
  const hazir = hazirMi(pot);
  const durum = pot.payment
    ? { ODENDI: "Teslim bekliyor", TESLIM: "Tamamlandı" }[pot.payment.status]
    : hazir ? "Onayını bekliyor" : offer ? "Fiyatı izliyor" : "Arıyor";
  const hidden = <input type="hidden" name="potId" value={pot.id} />;

  return (
    <article id={`pot-${pot.id}`} className={`pot ${hazir ? "hazir" : ""}`}>
      <div className="pot-ust">
        <Kavanoz oran={oran} icon={pot.icon} />
        <div>
          <h2>{pot.name}</h2>
          <p className="bakiye">{tl(pot.balance)}</p>
          <p className="soluk">Hedef {tl(pot.target)}</p>
          <p className="tahmin">{forecast(state, pot)}</p>
        </div>
      </div>

      <div className="ajan">
        <div className="ajan-ust">
          <strong>🤖 {pot.name} ajanı</strong>
          <span className={`durum ${hazir ? "yesil" : ""}`}>{durum}</span>
        </div>
        <p className="istek">“{pot.wish}”</p>
        <ul className="yetki">
          <li>En fazla <b>{tl(pot.limit)}</b></li>
          <li>Yalnızca <b>bu pot</b></li>
          <li><b>Onaysız ödeyemez</b></li>
        </ul>

        {paid && pot.payment ? (
          <div className="teklif">
            <h3>{paid.title}</h3>
            <p className="soluk">{paid.seller} · {tl(pot.payment.amount)}</p>
            {pot.payment.status === "ODENDI" && (
              <div className="dugmeler">
                <form action={teslim}>{hidden}<Gonder>Geldi, sorun yok</Gonder></form>
                <form action={iade}>{hidden}<Gonder className="ikincil">Sorun var, iade iste</Gonder></form>
              </div>
            )}
          </div>
        ) : offer ? (
          <div className="teklif">
            <ol className="adimlar" key={`${state.month}-${pot.pick}-${pot.wish}`}>
              <li>{pot.scanned} seçenek taradım</li>
              <li>
                {pot.scanned - candidates(state, pot).length} tanesini eledim
                {Object.entries(pot.dropped).map(([neden, n]) => <span key={neden} className="elendi">{n} {neden}</span>)}
              </li>
              <li>{candidates(state, pot).length} uygun seçeneği fiyat ve puana göre karşılaştırdım</li>
              <li>Seçimim:</li>
            </ol>
            <div className="teklif-ust">
              <div>
                <h3>{offer.title}</h3>
                <p className="soluk">{offer.seller}{offer.date ? ` · ${Number(offer.date.slice(8))} ${offer.date.slice(5, 7) === "07" ? "Temmuz" : "Haziran"}` : ""} · ★ {offer.rating.toFixed(1).replace(".", ",")} · {offer.perks.join(", ")} · {offer.refundable ? "iade edilebilir" : "iade edilemez"}</p>
              </div>
              <p className="fiyat">{tl(pot.seen!)}</p>
            </div>
            <p className="gerekce">
              {pot.note?.offerId === pot.pick ? <><em>Gemini:</em> {pot.note!.text}</> : reason(state, pot)}
            </p>
            <FiyatGrafigi points={history(state, offer.id)} />
            {hazir ? (
              <div className="dugmeler">
                <form action={onayla}>
                  {hidden}
                  <input type="hidden" name="offerId" value={offer.id} />
                  <input type="hidden" name="seen" value={pot.seen} />
                  <Gonder className="buyuk">Onayla ve öde</Gonder>
                </form>
                <form action={fiyatArtir}>{hidden}<Gonder className="ikincil">Fiyatı artır (demo)</Gonder></form>
              </div>
            ) : (
              <p className="eksik">{tl(pot.seen! - pot.balance)} daha birikince onayına sunacak.</p>
            )}
          </div>
        ) : (
          <p className="soluk">Ölçütlerine ve bütçene uyan seçenek yok; izlemeye devam ediyor.</p>
        )}

        <details>
          <summary>Görevi değiştir</summary>
          <form action={gorevDegistir}>
            {hidden}
            <label>Ne istediğini yaz <textarea name="wish" rows={3} defaultValue={pot.wish} /></label>
            <label>Yetki sınırı (TL) <input name="limit" defaultValue={pot.limit / 100} inputMode="decimal" /></label>
            <Gonder bekleme="Ajan okuyor…">Ajana ver</Gonder>
          </form>
        </details>
        {pot.custom && pot.payment?.status !== "ODENDI" && (
          <form action={potKapat} className="kapat">{hidden}<Gonder className="ikincil">Potu kapat</Gonder></form>
        )}
      </div>
    </article>
  );
}

export default async function Ana() {
  const state = await currentState();
  const birikti = state.spends.reduce((t, s) => t + s.saved, 0);
  return (
    <>
      <section className="sahne">
        <div>
          <p className="ay">{monthName(state.month)}</p>
          <h1>Sen harcarken biriksin, ajanın fiyatı kollasın.</h1>
          <p className="ipucu">👉 {ipucu(state)}</p>
        </div>
        <div className="dugmeler">
          <Tur />
          <form action={ilerlet}><Gonder className="buyuk cam" bekleme="Ajanlar tarıyor…">1 ay ilerlet ⏩</Gonder></form>
          <form action={sifirla}><Gonder className="cam">Baştan başla</Gonder></form>
        </div>
      </section>

      {state.flash && <p key={`${state.logs.length}-${state.flash.text}`} role="status" className={`mesaj ${state.flash.tone}`}>{state.flash.text}</p>}

      <section className="kart yeni">
        <div>
          <h2>Kendi potunu aç</h2>
          <p className="soluk">Ne almak istediğini bir cümleyle yaz; potu ve ajanı kurulsun.</p>
        </div>
        <form action={potAc}>
          <input name="wish" required maxLength={300} placeholder="Yazın disk frenli bir bisiklet almak istiyorum, 8.000 TL" aria-label="Ne almak istiyorsun?" />
          <Gonder bekleme="Ajan kuruluyor…">Pot aç</Gonder>
        </form>
      </section>

      <section className="potlar" id="potlar">
        {[...state.pots].sort((a, b) => Number(!!b.custom) - Number(!!a.custom)).map((pot) => <PotKarti key={pot.id} state={state} pot={pot} />)}
      </section>

      <div className="alt">
        <section className="kart" id="akis">
          <h2>Bu ay para nasıl birikti?</h2>
          {state.spends.length === 0 ? (
            <p className="soluk">Henüz harcama yok. Bir ay ilerlet.</p>
          ) : (
            <>
              <p className="soluk">Harcamalardan küsurat ve yüzdeyle <b>{tl(birikti)}</b>, ayrıca aylık aktarımlar.</p>
              <ul className="akis">
                {state.spends.map((s, i) => (
                  <li key={i} style={{ animationDelay: `${i * 90}ms` }}>
                    <span>{s.shop}</span><span className="soluk">{tl(s.amount)}</span><b>+{tl(s.saved)}</b>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <section className="kart">
          <h2>Ajanlar ne yapıyor?</h2>
          <ol className="gunluk">
            {state.logs.slice(0, 9).map((l, i) => (
              <li key={i} className={l.decision ?? ""}>
                <small>{monthName(l.month)} · {l.actor} · {l.pot}</small>
                {l.text}
              </li>
            ))}
          </ol>
        </section>
      </div>

      <section className="kart sinir" id="sinir">
        <div>
          <h2>Sınırları dene</h2>
          <p className="soluk">Ajan kuralı aşmaya çalışırsa ne olur? İkisi de para çekilmeden durur.</p>
        </div>
        <div className="dugmeler">
          <form action={baskaPot}><input type="hidden" name="from" value="kulaklik" /><Gonder className="ikincil">Tatili kulaklık parasıyla öde</Gonder></form>
          <form action={sinirAsimi}><Gonder className="ikincil">Sınır üstü bilet al</Gonder></form>
        </div>
      </section>

      <p className="soluk model">
        {hasKey() ? `Gerekçe ve görev okuma: ${modelName()}. Seçim sınırları ve ödeme kararı kurallarda.` : "Yapay zekâ anahtarı tanımlı değil: ajan şu an kural tabanlı çalışıyor."}
      </p>
    </>
  );
}
