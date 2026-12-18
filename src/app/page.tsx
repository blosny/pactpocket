import { SAMPLES, candidates, expired, forecast, history, monthName, offerById, reason, type Pot, type State } from "../domain/engine.ts";
import { tl } from "../domain/money.ts";
import { hasKey, kotaDoldu, modelName } from "../server/gemini.ts";
import { currentState } from "../server/visitor.ts";
import {
  baskaPot, fiyatArtir, gorevDegistir, iade, ilerlet, onayla, ornekYukle, potAc, potKapat, sinirAsimi, teslim, yetkiUzat,
} from "./actions.ts";
import { FiyatGrafigi } from "./chart.tsx";
import { Gonder } from "./parts.tsx";
import { Tur } from "./tour.tsx";

export const dynamic = "force-dynamic";

const hazirMi = (p: Pot) => !p.payment && p.pick !== undefined && p.balance >= (p.seen ?? Infinity);
const karar = { IZIN: "İzin verildi", RED: "Engellendi", YENIDEN_SOR: "Tekrar soruldu" } as const;
const kim: Record<State["logs"][number]["actor"], string> = {
  Ajan: "Alışveriş ajanı", "Kural motoru": "Güvenlik kontrolü", Kullanıcı: "Sen", Birikim: "Birikim", Ödeme: "Ödeme",
};
type Olay = State["logs"][number];

/** Kullanıcının hikâyede bulunduğu adım (1–4); 5 hepsi tamam. */
function adim(state: State): number {
  if (!state.pots.length) return 1;
  if (state.pots.every((p) => p.payment?.status === "TESLIM")) return 5;
  if (state.pots.some((p) => p.payment?.status === "ODENDI")) return 4;
  if (state.pots.some(hazirMi)) return 3;
  return 2;
}

const ASAMALAR = [
  ["Pot kur", "Almak istediğin şeyi yaz, potun ve ajanın kurulsun."],
  ["Biriksin", "Harcadıkça pot dolar, ajan fiyatı senin yerine izler."],
  ["Onayla", "Ajan en uygun seçeneği önerir, ödemeyi sen onaylarsın."],
  ["Teslim", "Ürün gelince tamam de, sorun varsa parayı pota geri al."],
] as const;

function PotFormu() {
  return (
    <form action={potAc} className="pot-formu">
      <label htmlFor="wish">Ne almak istiyorsun? Bir cümleyle yaz, pot ve ajanı kurulsun.</label>
      <div className="satir">
        <input id="wish" name="wish" required maxLength={300} placeholder="Yazın disk frenli bir bisiklet almak istiyorum, 8.000 TL" />
        <Gonder className="birincil" bekleme="Ajan kuruluyor…">Pot aç</Gonder>
      </div>
      <p className="soluk kucuk" style={{ marginTop: 6 }}>Katalogda uçuş, kulaklık, telefon, bisiklet ve üyelik var. Kişisel bilgi (ad, telefon, kart no vb.) yazma; yazdığın cümle yapay zekâ servisine gönderilir. <a href="/gizlilik">Gizlilik notu</a></p>
    </form>
  );
}

function Giris() {
  return (
    <section className="panel giris" id="giris">
      <h2>PactPocket nedir?</h2>
      <p>
        Paycell içinde çalışması düşünülen bir özellik: hedefin için biriktirirsin, bir alışveriş ajanı o hedefe uygun
        seçenekleri tarar ve fiyatı izler, ödemeyi ise yalnızca sen onaylarsın.
      </p>
      <ul>
        <li><b>Pot:</b> her hedefin (tatil, telefon, bisiklet) ayrı parası vardır. Harcadıkça küsuratlar ve yüzdeler potta birikir.</li>
        <li><b>Ajan:</b> her potun kendi ajanı vardır. Seçenekleri tarar, neden elediğini gösterir, fiyatı izler ve öneri sunar.</li>
        <li><b>Onay:</b> ajan ödeme yapamaz. Ödeme, sen onaylayınca ve yalnızca o potun parasıyla yapılır; kuralları yapay zekâ değil kod uygular.</li>
        <li><b>Yetki süresi:</b> ajana tutar ve bitiş tarihi verirsin; süre dolunca ajan durur.</li>
        <li><b>Bu demoda:</b> harcamalar, ödeme, firmalar ve fiyatlar temsilidir; gerçek para hareketi yoktur.</li>
      </ul>

      <div className="yollar">
        <div className="yol">
          <h3>Hızlı bakış</h3>
          <p>Yaklaşık bir dakikalık, altyazılı bir tur. Birikim, öneri, fiyat artışı, ödeme, iade ve sınırlar sırayla oynar.</p>
          <Tur className="birincil" />
        </div>
        <div className="yol">
          <h3>Kendin dene</h3>
          <p>Tek bir örnek pot (Kapadokya tatili) yüklenir; ayları kendin ilerletir, kendin onaylarsın. Dilersen sonra yenilerini eklersin.</p>
          <form action={ornekYukle}><input type="hidden" name="id" value="tatil" /><Gonder bekleme="Yükleniyor…">Örnek pot yükle</Gonder></form>
        </div>
      </div>
      <PotFormu />

      <div className="ikili">
        <div>
          <h3 className="kart-baslik">Bir yapay zekâ asistanından farkı ne?</h3>
          <table className="fark">
            <thead><tr><th></th><th>Genel asistan (ör. ChatGPT)</th><th>PactPocket</th></tr></thead>
            <tbody>
              <tr><th>Para</th><td>Para tutmaz; ödeme için sen siteye gidersin.</td><td>Hedefe ayrılmış pot parası vardır.</td></tr>
              <tr><th>Yetki</th><td>Öneri verir, tutar ve süre sınırı yoktur.</td><td>Tutar, pot ve süre sınırı vardır; onaysız ödeyemez.</td></tr>
              <tr><th>Takip</th><td>Sen sorunca o anki duruma bakar.</td><td>Her ay kendiliğinden tarar, fiyat düşünce haber verir.</td></tr>
              <tr><th>Kayıt</th><td>Sohbet geçmişi.</td><td>Her karar kayıtlı: neyi eledi, neden izin verdi veya durdurdu.</td></tr>
            </tbody>
          </table>
        </div>
        <div>
          <h3 className="kart-baslik">Paycell içinde nerede durur?</h3>
          <div className="telefon" aria-label="Konsept ekran: cüzdan uygulamasında Potlarım sekmesi">
            <div className="sekmeler"><span>Cüzdan</span><span>Kartlar</span><span className="acik">Potlarım</span><span>Ödemeler</span></div>
            <div className="mini">
              <b>Kapadokya tatili</b><span>₺3.585 / ₺6.000</span>
              <div className="cubuk"><i style={{ width: "60%" }} /></div>
              <p>Ajan önerisi hazır · <u>İncele ve onayla</u></p>
            </div>
            <div className="mini">
              <b>Kulaklık</b><span>₺2.008 / ₺4.500</span>
              <div className="cubuk"><i style={{ width: "45%" }} /></div>
              <p>Ajan fiyatı izliyor</p>
            </div>
          </div>
          <p className="soluk kucuk" style={{ marginTop: 8 }}>
            Konsept çizimi; mevcut Paycell uygulaması değildir. Paycell’in herkese açık bir geliştirici API’si bulamadık;
            gerçek ürün için ödeme ve cüzdan bağlantısını Turkcell tarafı sağlar. Bu demoda o bağlantı sahtedir.
          </p>
        </div>
      </div>
    </section>
  );
}

function Siradaki({ state }: { state: State }) {
  const a = adim(state);
  const hazir = state.pots.find(hazirMi);
  const odenen = state.pots.find((p) => p.payment?.status === "ODENDI");
  const bitti = state.month >= 11;
  const metin: Record<number, string> = {
    2: "Harcamalar akarken potlar dolar ve ajanlar fiyatı izler. Bir ay ilerlet.",
    3: `${hazir?.name} potu yetti; ajanın önerisi hazır. Aşağıda incele ve onayla.`,
    4: `${odenen?.name} için ödeme yapıldı. Ürün geldiyse onayla, sorun varsa iade iste.`,
    5: "Tüm hedefler tamamlandı. Yeni bir pot açabilir veya baştan başlayabilirsin.",
  };
  return (
    <section className="panel siradaki">
      <div>
        <small>Sıradaki adım</small>
        <p>{metin[a]}</p>
      </div>
      <div className="dugmeler">
        {a === 3 && <a href={`#pot-${hazir!.id}`}><button type="button" className="birincil">Öneriyi incele</button></a>}
        {a === 4 && <a href={`#pot-${odenen!.id}`}><button type="button" className="birincil">Teslimi sonuçlandır</button></a>}
        {bitti ? <button disabled>Demo yılı bitti</button> : (
          <form action={ilerlet}><Gonder className={a === 2 ? "birincil" : ""} bekleme="Ajanlar tarıyor…">1 ay ilerlet</Gonder></form>
        )}
        <Tur />
      </div>
    </section>
  );
}

function PotKarti({ state, pot }: { state: State; pot: Pot }) {
  const oran = Math.min(100, Math.round((pot.balance / pot.target) * 100));
  const offer = pot.pick ? offerById(pot.pick) : undefined;
  const paid = pot.payment ? offerById(pot.payment.offerId) : undefined;
  const hazir = hazirMi(pot);
  const bitti = !pot.payment && expired(state, pot);
  const durum = pot.payment
    ? { ODENDI: "Teslim bekliyor", TESLIM: "Tamamlandı" }[pot.payment.status]
    : bitti ? "Yetkisi bitti" : hazir ? "Onayını bekliyor" : offer ? "Fiyatı izliyor" : "Arıyor";
  const hidden = <input type="hidden" name="potId" value={pot.id} />;
  const ucretsiz = offer ? candidates(state, pot).length : 0;
  const modelNote = pot.note && pot.note.offerId === pot.pick ? pot.note.text : undefined;

  return (
    <article id={`pot-${pot.id}`} className={`pot ${hazir ? "hazir" : ""}`}>
      <header className="pot-ust">
        <h3>{pot.name}</h3>
        <span className={`durum ${hazir ? "vurgu" : pot.payment?.status === "TESLIM" ? "yesil" : ""}`}>{durum}</span>
      </header>
      {!pot.payment && !bitti && (
        <p className="izle">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden className="radar"><circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="5" /><path className="tara" d="M12 12 L12 2" /></svg>
          <span><b>Ajan izliyor</b> · her ay {pot.scanned} seçeneği yeniden tarar · son tarama {monthName(state.month)}</span>
        </p>
      )}
      <p className="tutar">{tl(pot.balance)} <span>/ {tl(pot.target)}</span></p>
      <div className="cubuk" role="progressbar" aria-label="Hedefe yakınlık" aria-valuenow={oran} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${oran}%` }} /></div>
      <p className="soluk kucuk">%{oran} · {forecast(state, pot)}</p>

      <dl className="gorev">
        <div><dt>Ajanın görevi</dt><dd>“{pot.wish}”</dd></div>
        <div><dt>Yetkisi</dt><dd>En çok {tl(pot.limit)} · yalnızca bu pot · {monthName(pot.until)} ayına kadar · onaysız ödeyemez</dd></div>
      </dl>

      {paid && pot.payment ? (
        <div className="oneri">
          <span className="etiket">Ödenen</span>
          <div className="oneri-baslik"><h4>{paid.title}</h4><span className="fiyat">{tl(pot.payment.amount)}</span></div>
          <p className="soluk kucuk">{paid.seller}</p>
          {pot.payment.status === "ODENDI" && (
            <div className="dugmeler" style={{ marginTop: 12 }}>
              <form action={teslim}>{hidden}<Gonder className="birincil">Geldi, sorun yok</Gonder></form>
              <form action={iade}>{hidden}<Gonder>Sorun var, iade iste</Gonder></form>
            </div>
          )}
        </div>
      ) : offer ? (
        <div className="oneri">
          <span className="etiket">Ajanın önerisi · {pot.scanned} seçenek tarandı, {ucretsiz} uygun</span>
          <div className="oneri-baslik">
            <h4>{offer.title}</h4>
            <span className="fiyat">{tl(pot.seen!)}</span>
          </div>
          <p className="soluk kucuk">
            {offer.seller}{offer.date ? ` · ${Number(offer.date.slice(8))} ${offer.date.slice(5, 7) === "07" ? "Temmuz" : "Haziran"}` : ""} · {offer.rating.toFixed(1).replace(".", ",")}/5 · {offer.perks.join(", ")} · {offer.refundable ? "iade edilebilir" : "iade edilemez"}
          </p>
          <p className="gerekce">
            <span className="kaynak">{modelNote ? "Gemini" : "Kural tabanlı"}</span>
            {modelNote ?? reason(state, pot)}
          </p>
          <FiyatGrafigi points={history(state, offer.id)} />
          {hazir ? (
            <div className="dugmeler">
              <form action={onayla}>
                {hidden}
                <input type="hidden" name="offerId" value={offer.id} />
                <input type="hidden" name="seen" value={pot.seen} />
                <Gonder className="birincil">Onayla ve öde</Gonder>
              </form>
              <form action={fiyatArtir}>{hidden}<Gonder>Fiyatı artır (demo)</Gonder></form>
            </div>
          ) : (
            <p className="eksik">{tl(pot.seen! - pot.balance)} daha birikince onayına sunacak.</p>
          )}
        </div>
      ) : bitti ? (
        <div className="oneri">
          <p><b>Ajanın yetkisi bitti.</b> Yenilemezsen arama, öneri ve ödeme yapılmaz.</p>
          <form action={yetkiUzat} style={{ marginTop: 10 }}>{hidden}<Gonder className="birincil">Yetkiyi 3 ay uzat</Gonder></form>
        </div>
      ) : (
        <div className="oneri"><p className="soluk">Ölçütlerine ve bütçene uyan seçenek yok; ajan izlemeye devam ediyor.</p></div>
      )}

      <details>
        <summary>Görevi değiştir</summary>
        <form action={gorevDegistir}>
          {hidden}
          <label>Ne istediğini yaz <textarea name="wish" rows={3} defaultValue={pot.wish} /></label>
          <label>Yetki sınırı (TL) <input name="limit" defaultValue={pot.limit / 100} inputMode="decimal" /></label>
          <label>Yetki bitişi
            <select name="until" defaultValue={Math.max(pot.until, state.month)}>
              {Array.from({ length: 12 - state.month }, (_, k) => state.month + k).map((m) => <option key={m} value={m}>{monthName(m)}</option>)}
            </select>
          </label>
          <Gonder bekleme="Ajan okuyor…">Ajana ver</Gonder>
        </form>
      </details>
      {pot.custom && pot.payment?.status !== "ODENDI" && (
        <form action={potKapat} className="kapat">{hidden}<Gonder className="metin">Potu kapat</Gonder></form>
      )}
    </article>
  );
}

function Huni({ f }: { f: NonNullable<Olay["funnel"]> }) {
  return (
    <div className="huni" role="img" aria-label={`${f.baktim} seçeneğe baktı, ${f.elendi} tanesini eledi, ${f.kaldi} tanesi kaldı`}>
      <span><b>{f.baktim}</b>seçeneğe baktı</span>
      <i aria-hidden>→</i>
      <span className="elendi"><b>{f.elendi}</b>tanesini eledi</span>
      <i aria-hidden>→</i>
      <span className="kaldi"><b>{f.kaldi}</b>kaldı</span>
    </div>
  );
}

function Akis({ state }: { state: State }) {
  return (
    <section className="akis" id="akis" aria-label="Ajanlar ne yapıyor?">
      <header>
        <h2>Ajanlar ne yapıyor? <span className="canli"><i />Canlı</span></h2>
        <p>Her pota bağlı ajan aynı üç işi yapar. Son söz her zaman sende.</p>
        <ol className="uc">
          <li><b>1</b><span>Tarar<small>Katalogdaki seçeneklere bakar</small></span></li>
          <li><b>2</b><span>Eler<small>İsteğine ve bütçene uymayanı çıkarır</small></span></li>
          <li><b>3</b><span>Önerir<small>En iyisini sunar, onayını bekler</small></span></li>
        </ol>
      </header>
      {state.logs.length === 0 ? (
        <p className="bos">Henüz bir şey olmadı. Pot kurunca ajan burada çalışmaya başlar.</p>
      ) : (
        <ol className="gunluk">
          {state.logs.slice(0, 12).map((l, i) => (
            <li key={`${state.logs.length}-${i}`} className={`olay ${l.decision ?? ""} ${l.actor === "Ajan" ? "ajan" : ""}`}>
              <div className="olay-ust">
                <b>{kim[l.actor]}</b><span>{l.pot} · {monthName(l.month)}</span>
                {l.decision && <span className={`rozet ${l.decision}`}>{karar[l.decision]}</span>}
              </div>
              <p className="olay-baslik">{l.text}</p>
              {l.funnel && <Huni f={l.funnel} />}
              {l.lines && <ul>{l.lines.map((x) => <li key={x}>{x}</li>)}</ul>}
              {l.more && <details><summary>Neden elendiler?</summary><p>{l.more.join(" ")}</p></details>}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export default async function Ana() {
  const state = await currentState();
  const a = adim(state);
  const birikti = state.spends.reduce((t, s) => t + s.saved, 0);
  return (
    <>
      <section className="baslik">
        <span className="etiket-ac">Paycell için özellik fikri · çalışan prototip</span>
        <h1>Sen harcarken biriksin, ajanın fiyatı kollasın, ödemeyi sen onayla.</h1>
        <p>Hedef bazlı potlar, her pota bağlı bir alışveriş ajanı ve her ödemede senin onayın.</p>
      </section>

      <ol className={`asamalar ${state.pots.length ? "kompakt" : ""}`} id="adimlar" aria-label="Demo adımları">
        {ASAMALAR.map(([ad, aciklama], i) => (
          <li key={ad} className={i + 1 < a ? "tamam" : i + 1 === a ? "simdi" : ""} aria-current={i + 1 === a ? "step" : undefined}>
            <b>{ad}</b><span>{aciklama}</span>
          </li>
        ))}
      </ol>

      {hasKey() && kotaDoldu() && (
        <p role="alert" className="uyari">
          <b>Yapay zekâ kullanım limiti doldu.</b> Lütfen site sahibine haber verin. Demo çalışmaya devam ediyor; gerekçeler
          şimdilik kural tabanlı üretiliyor, bir süre sonra model kendiliğinden geri gelir.
        </p>
      )}

      {state.pots.length === 0 ? <Giris /> : <Siradaki state={state} />}

      {state.flash && <p key={`${state.logs.length}-${state.flash.text}`} role="status" className={`mesaj ${state.flash.tone}`}>{state.flash.text}</p>}

      {state.pots.length > 0 && (
        <div className="ana">
          <div className="potlar" id="potlar">
            {[...state.pots].sort((x, y) => Number(!!y.custom) - Number(!!x.custom)).map((pot) => <PotKarti key={pot.id} state={state} pot={pot} />)}

            <section className="panel">
              {SAMPLES.some((x) => !state.pots.some((p) => p.id === x.id)) && (
                <div className="dugmeler" style={{ marginBottom: 14 }}>
                  <span className="soluk kucuk">Bir örnek daha ekle:</span>
                  {SAMPLES.filter((x) => !state.pots.some((p) => p.id === x.id)).map((x) => (
                    <form key={x.id} action={ornekYukle}><input type="hidden" name="id" value={x.id} /><Gonder bekleme="Ekleniyor…">{x.name}</Gonder></form>
                  ))}
                </div>
              )}
              <PotFormu />
            </section>

            {state.spends.length > 0 && (
              <section className="panel">
                <h2 className="kart-baslik">Bu ay para nasıl birikti?</h2>
                <p className="soluk kucuk">Harcamalardan küsurat ve yüzdeyle {tl(birikti)}, ayrıca aylık aktarımlar.</p>
                <div className="akim">
                  {state.spends.map((s, i) => (
                    <div key={i} style={{ display: "contents" }}>
                      <span>{s.shop}</span><span className="sag soluk">{tl(s.amount)}</span><span className="sag artis">+{tl(s.saved)}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {state.pots.some((p) => p.id === "tatil" && !p.payment) && (
            <section className="panel sinir" id="sinir">
              <div>
                <h2 className="kart-baslik">Sınırları dene</h2>
                <p className="soluk kucuk">Ajan kuralı aşmaya çalışırsa ne olur? İkisi de para çekilmeden durur.</p>
              </div>
              <div className="dugmeler">
                <form action={baskaPot}><input type="hidden" name="from" value="kulaklik" /><Gonder>Tatili kulaklık parasıyla öde</Gonder></form>
                <form action={sinirAsimi}><Gonder>Sınır üstü bilet al</Gonder></form>
              </div>
            </section>
            )}
          </div>
          <aside className="yan"><Akis state={state} /></aside>
        </div>
      )}

      <p className="model">
        {hasKey() ? `Gerekçe ve görev okuma: ${modelName()}. Seçim sınırları ve ödeme kararı kurallarda.` : "Yapay zekâ anahtarı tanımlı değil: ajan şu an kural tabanlı çalışıyor."}
      </p>
    </>
  );
}
