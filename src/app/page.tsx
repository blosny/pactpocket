import Link from "next/link";
import { SAMPLES, candidates, expired, forecast, history, monthName, offerById, reason, type Pot, type State } from "../domain/engine.ts";
import { TARZ_METNI, oneriler, profil } from "../domain/habits.ts";
import { tl } from "../domain/money.ts";
import { hasKey, kotaDoldu } from "../server/gemini.ts";
import { currentState } from "../server/visitor.ts";
import {
  baskaPot, sifirla as sifirlaAction, fiyatArtir, gorevDegistir, iade, ilerlet, kisisellestir, onayla, oneriAc, oneriGizle, ornekYukle, potAc, potKapat, sinirAsimi, teslim, yetkiUzat,
} from "./actions.ts";
import { FiyatGrafigi } from "./chart.tsx";
import { Gonder } from "./parts.tsx";
import { Gezinti } from "./tour.tsx";

export const dynamic = "force-dynamic";

const hazirMi = (p: Pot) => !p.payment && p.pick !== undefined && p.balance >= (p.seen ?? Infinity);
const karar = { IZIN: "İzin verildi", RED: "Engellendi", YENIDEN_SOR: "Tekrar soruldu" } as const;
const kim: Record<State["logs"][number]["actor"], string> = {
  Ajan: "Ajan", "Kural motoru": "Güvenlik kontrolü", Kullanıcı: "Sen", Birikim: "Birikim", Ödeme: "Ödeme",
};
const TARZ_KISA = {
  tasarruflu: "Ajan fiyata öncelik veriyor.",
  dengeli: "Ajan fiyat ile puanı dengeliyor.",
  konforlu: "Ajan puanı yüksek olana biraz daha pay veriyor.",
} as const;

/** Hikâyedeki yer: 1 pot yok, 2 birikiyor, 3 onay bekliyor, 4 teslim bekliyor, 5 bitti. */
function adim(state: State): number {
  if (!state.pots.length) return 1;
  if (state.pots.every((p) => p.payment?.status === "TESLIM")) return 5;
  if (state.pots.some((p) => p.payment?.status === "ODENDI")) return 4;
  if (state.pots.some(hazirMi)) return 3;
  return 2;
}

function durumu(state: State, pot: Pot): { metin: string; ton: "vurgu" | "yesil" | "" } {
  if (pot.payment) return pot.payment.status === "TESLIM" ? { metin: "Tamamlandı", ton: "yesil" } : { metin: "Teslim bekliyor", ton: "vurgu" };
  if (expired(state, pot)) return { metin: "Yetkisi bitti", ton: "" };
  if (hazirMi(pot)) return { metin: "Onayını bekliyor", ton: "vurgu" };
  return { metin: pot.pick ? "Ajan izliyor" : "Ajan arıyor", ton: "" };
}

function Halka({ oran }: { oran: number }) {
  const r = 22;
  const c = 2 * Math.PI * r;
  return (
    <svg className="halka" viewBox="0 0 56 56" role="img" aria-label={`Hedefin yüzde ${oran} kadarı`}>
      <circle cx="28" cy="28" r={r} className="iz" />
      <circle cx="28" cy="28" r={r} className="dolu" strokeDasharray={`${(c * oran) / 100} ${c}`} transform="rotate(-90 28 28)" />
      <text x="28" y="32" textAnchor="middle">%{oran}</text>
    </svg>
  );
}

function PotFormu({ baslik }: { baslik: string }) {
  return (
    <form action={potAc} className="pot-formu">
      <label htmlFor="wish">{baslik}</label>
      <div className="satir">
        <input id="wish" name="wish" required maxLength={300} placeholder="Mutfak robotu, 7.000 TL" />
        <Gonder className="birincil" bekleme="Kuruluyor…">Pot aç</Gonder>
      </div>
      <p className="not">Kişisel bilgi yazma. <Link href="/gizlilik">Gizlilik notu</Link></p>
    </form>
  );
}

function Karsilama() {
  return (
    <div className="karsila">
      <span className="rozet-ust">Paycell özellik fikri · prototip</span>
      <h1>Hedefin için biriktir.</h1>
      <p className="alt">Ajan arasın, ödemeyi sen onayla.</p>
      <ul className="uclu">
        <li><svg viewBox="0 0 24 24"><path d="M5 9h14v10H5zM8 9V6h8v3" /></svg><span><b>Pot</b>Her hedefin ayrı parası</span></li>
        <li><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6" /><path d="M16 16l4 4" /></svg><span><b>Ajan</b>Tarar, eler, fiyatı izler</span></li>
        <li><svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10" /></svg><span><b>Sen</b>Ödemeyi yalnızca sen onaylarsın</span></li>
      </ul>
      <Link href="/?gezi=1" className="dugme birincil buyuk">Rehberle gez</Link>
      <form action={ornekYukle}>
        <input type="hidden" name="id" value="tatil" />
        <Gonder className="buyuk tam" bekleme="Yükleniyor…">Örnek pot ile dene</Gonder>
      </form>
      <PotFormu baslik="Ya da kendi hedefini yaz" />
    </div>
  );
}

function PotKarti({ state, pot, gezi }: { state: State; pot: Pot; gezi: boolean }) {
  const oran = Math.min(100, Math.round((pot.balance / pot.target) * 100));
  const d = durumu(state, pot);
  return (
    <Link href={`/?pot=${pot.id}${gezi ? "&gezi=1" : ""}`} className={`kart-pot ${hazirMi(pot) ? "hazir" : ""}`} id={`pot-${pot.id}`}>
      <Halka oran={oran} />
      <div>
        <b>{pot.name}</b>
        <span className="tutar-kucuk">{tl(pot.balance)} <i>/ {tl(pot.target)}</i></span>
        <span className={`durum ${d.ton}`}>{!pot.payment && !expired(state, pot) && pot.pick && <i className="nabiz" />}{d.metin}</span>
      </div>
      <span className="ok" aria-hidden>›</span>
    </Link>
  );
}

function Analiz({ state }: { state: State }) {
  if (!state.gecmis?.length) {
    return <section className="blok"><h2>Harcama analizi</h2><p className="soluk">İlk ay geçince ajan harcama tarzına bakar.</p></section>;
  }
  const p = profil(state);
  const acik = state.kisisellestir !== false;
  return (
    <section className="blok">
      <div className="blok-ust">
        <h2>Harcama analizi</h2>
        <form action={kisisellestir}><Gonder className="anahtar" bekleme="…">{acik ? "Açık" : "Kapalı"}</Gonder></form>
      </div>
      {acik ? (
        <>
          <p><b>Tarzın: {p.tarz}.</b> {TARZ_KISA[p.tarz]}</p>
          <p className="soluk">Keyif harcamaların (kafe, yemek, eğlence, giyim) toplamın %{p.serbestYuzde}’i.</p>
          {p.kullanilmayan.map((k) => (
            <p key={k.kategori} className="gizli"><b>Dikkat ettim:</b> {k.ornek} harcamanı gördüm. {k.neden}</p>
          ))}
          <details><summary>Nasıl çalışır?</summary><p>{TARZ_METNI[p.tarz]} Yalnızca kural çalışır; yapay zekâ harcamalarını görmez.</p></details>
        </>
      ) : (
        <p className="soluk">Ajan harcamalarına bakmıyor; aramayı varsayılan dengeyle yapıyor.</p>
      )}
    </section>
  );
}

function Oneriler({ state }: { state: State }) {
  const liste = oneriler(state);
  if (!liste.length) return null;
  return (
    <section className="blok vurgulu">
      <h2>Harcamalarına göre</h2>
      {liste.map((o) => (
        <div key={o.id} className="oneri-kart">
          <p><b>{o.baslik}</b><br /><span className="soluk">{o.neden}</span></p>
          {o.soru && <p className="soluk kucuk">Evet dersen: {o.potlar.length} pot açılır (balayı tatili, mutfak robotu). Hayır dersen bir daha sormam.</p>}
          <div className="dugmeler">
            <form action={oneriAc}><input type="hidden" name="id" value={o.id} /><Gonder className="birincil" bekleme="Açılıyor…">{o.soru ? "Evet, öner" : "Pot aç"}</Gonder></form>
            <form action={oneriGizle}><input type="hidden" name="id" value={o.id} /><Gonder className="metin">{o.soru ? "Hayır" : "Şimdi değil"}</Gonder></form>
          </div>
        </div>
      ))}
    </section>
  );
}

function Birikim({ state }: { state: State }) {
  if (!state.spends.length) return null;
  const toplam = state.spends.reduce((t, s) => t + s.saved, 0);
  return (
    <section className="blok">
      <h2>Bu ay potlarına {tl(toplam)} aktı</h2>
      <p className="soluk">Alışverişlerinin küsuratı yukarı yuvarlanır, fark potuna gider.</p>
      <details>
        <summary>Harcamalar</summary>
        <div className="akim">
          {state.spends.map((s, i) => (
            <div key={i} style={{ display: "contents" }}><span>{s.shop}</span><span className="sag soluk">{tl(s.amount)}</span><span className="sag artis">+{tl(s.saved)}</span></div>
          ))}
        </div>
      </details>
    </section>
  );
}

function Potlarim({ state, gezi }: { state: State; gezi: boolean }) {
  const bos = SAMPLES.filter((x) => !state.pots.some((p) => p.id === x.id));
  return (
    <div className="ekran">
      <h1 className="ekran-baslik">Potlarım</h1>
      <div className="potlar">{state.pots.map((pot) => <PotKarti key={pot.id} state={state} pot={pot} gezi={gezi} />)}</div>
      <Oneriler state={state} />
      <Birikim state={state} />
      <Analiz state={state} />
      <details className="blok">
        <summary>Yeni pot ekle</summary>
        {bos.length > 0 && (
          <div className="dugmeler" style={{ margin: "10px 0" }}>
            {bos.map((x) => <form key={x.id} action={ornekYukle}><input type="hidden" name="id" value={x.id} /><Gonder bekleme="Ekleniyor…">Örnek: {x.name}</Gonder></form>)}
          </div>
        )}
        <PotFormu baslik="Ne almak istiyorsun?" />
      </details>
    </div>
  );
}

function PotDetay({ state, pot, gezi }: { state: State; pot: Pot; gezi: boolean }) {
  const oran = Math.min(100, Math.round((pot.balance / pot.target) * 100));
  const offer = pot.pick ? offerById(pot.pick) : undefined;
  const paid = pot.payment ? offerById(pot.payment.offerId) : undefined;
  const hazir = hazirMi(pot);
  const bitti = !pot.payment && expired(state, pot);
  const hidden = <input type="hidden" name="potId" value={pot.id} />;
  const uygun = offer ? candidates(state, pot).length : 0;
  const elenen = Object.entries(pot.dropped);
  const modelNote = pot.note && pot.note.offerId === pot.pick ? pot.note.text : undefined;
  const d = durumu(state, pot);
  return (
    <div className="ekran" id={`pot-${pot.id}`}>
      <Link href={gezi ? "/?gezi=1" : "/"} className="geri">‹ Potlarım</Link>
      <div className="detay-ust">
        <Halka oran={oran} />
        <div>
          <h1 className="ekran-baslik">{pot.name}</h1>
          <p className="tutar">{tl(pot.balance)} <span>/ {tl(pot.target)}</span></p>
          <span className={`durum ${d.ton}`}>{d.metin}</span>
        </div>
      </div>
      <p className="soluk kucuk">{forecast(state, pot)}</p>

      <section className="blok">
        <h2>Ajan</h2>
        <p className="soluk">“{pot.wish}”</p>

        {paid && pot.payment ? (
          <div className="oneri">
            <span className="etiket">Ödendi</span>
            <div className="oneri-baslik"><h3>{paid.title}</h3><span className="fiyat">{tl(pot.payment.amount)}</span></div>
            <p className="soluk kucuk">{paid.seller}</p>
            {pot.payment.status === "ODENDI" && (
              <div className="dugmeler" style={{ marginTop: 12 }}>
                <form action={teslim}>{hidden}<Gonder className="birincil" bekleme="Kaydediliyor…">Geldi, sorun yok</Gonder></form>
                <form action={iade}>{hidden}<Gonder bekleme="İade ediliyor…">Sorun var, iade iste</Gonder></form>
              </div>
            )}
          </div>
        ) : bitti ? (
          <div className="oneri">
            <p><b>Ajanın yetkisi bitti.</b> Yenilemezsen ajan aramaz ve ödeme yapılamaz.</p>
            <form action={yetkiUzat} style={{ marginTop: 10 }}>{hidden}<Gonder className="birincil">Yetkiyi 3 ay uzat</Gonder></form>
          </div>
        ) : offer ? (
          <div className="oneri">
            <div className="huni" role="img" aria-label={`${pot.scanned} seçeneğe baktı, ${pot.scanned - uygun} tanesini eledi, ${uygun} tanesi kaldı`}>
              <span><b>{pot.scanned}</b>baktı</span><i aria-hidden>›</i>
              <span className="elendi"><b>{pot.scanned - uygun}</b>eledi</span><i aria-hidden>›</i>
              <span className="kaldi"><b>{uygun}</b>kaldı</span>
            </div>
            <span className="etiket">Ajanın seçimi</span>
            <div className="oneri-baslik"><h3>{offer.title}</h3><span className="fiyat">{tl(pot.seen!)}</span></div>
            <p className="soluk kucuk">{offer.seller} (Paycell anlaşmalı, temsilî) · {offer.rating.toFixed(1).replace(".", ",")}/5 · {offer.refundable ? "iade edilebilir" : "iade edilemez"}</p>
            <p className="gerekce"><b>{modelNote ? "Yapay zekâ gerekçesi" : "Gerekçe"}</b>{modelNote ?? reason(state, pot)}</p>
            {hazir ? (
              <form action={onayla}>
                {hidden}
                <input type="hidden" name="offerId" value={offer.id} />
                <input type="hidden" name="seen" value={pot.seen} />
                <Gonder className="birincil buyuk tam" bekleme="Ödeniyor…">Onayla ve öde · {tl(pot.seen!)}</Gonder>
              </form>
            ) : (
              <p className="eksik">{tl(pot.seen! - pot.balance)} daha birikince onayına sunacak.</p>
            )}
            <details><summary>Fiyat geçmişi</summary><FiyatGrafigi points={history(state, offer.id)} /></details>
            {elenen.length > 0 && (
              <details><summary>Neden diğerleri elendi?</summary>
                <ul className="liste">{elenen.map(([why, n]) => <li key={why}>{n} seçenek {why}</li>)}</ul>
              </details>
            )}
          </div>
        ) : (
          <div className="oneri"><p className="soluk">Ölçütlerine ve bütçene uyan seçenek yok; ajan izlemeye devam ediyor.</p></div>
        )}
      </section>

      <details className="blok">
        <summary>Ajanın yetkisi ve demo araçları</summary>
        <p className="soluk kucuk" style={{ margin: "8px 0" }}>En çok {tl(pot.limit)} · yalnızca bu pot · {monthName(pot.until)} ayına kadar · onaysız ödeyemez.</p>
        <form action={gorevDegistir}>
          {hidden}
          <label>Ne istediğini yaz <textarea name="wish" rows={2} defaultValue={pot.wish} /></label>
          <label>Yetki sınırı (TL) <input name="limit" defaultValue={pot.limit / 100} inputMode="decimal" /></label>
          <label>Yetki bitişi
            <select name="until" defaultValue={Math.max(pot.until, state.month)}>
              {Array.from({ length: 12 - state.month }, (_, k) => state.month + k).map((m) => <option key={m} value={m}>{monthName(m)}</option>)}
            </select>
          </label>
          <Gonder bekleme="Ajan okuyor…">Ajana ver</Gonder>
        </form>
        <div className="dugmeler" style={{ marginTop: 12 }}>
          {hazir && <form action={fiyatArtir}>{hidden}<Gonder>Fiyatı artır (demo)</Gonder></form>}
          {pot.custom && pot.payment?.status !== "ODENDI" && <form action={potKapat}>{hidden}<Gonder className="metin">Potu kapat</Gonder></form>}
        </div>
      </details>
    </div>
  );
}

function Gunluk({ state }: { state: State }) {
  return (
    <div className="ekran">
      <h1 className="ekran-baslik">Ajan günlüğü</h1>
      <p className="soluk">Ajanın ne yaptığı ve güvenlik kontrolünün kararları.</p>
      {state.logs.length === 0 ? <p className="soluk" style={{ marginTop: 16 }}>Henüz bir şey olmadı.</p> : (
        <ol className="gunluk">
          {state.logs.slice(0, 14).map((l, i) => (
            <li key={`${state.logs.length}-${i}`} className={`olay ${l.decision ?? ""}`}>
              <div className="olay-ust"><b>{kim[l.actor]}</b><span>{l.pot} · {monthName(l.month)}</span>{l.decision && <span className={`rozet ${l.decision}`}>{karar[l.decision]}</span>}</div>
              <p className="olay-baslik">{l.text}</p>
              {l.lines && <ul>{l.lines.map((x) => <li key={x}>{x}</li>)}</ul>}
            </li>
          ))}
        </ol>
      )}
      {state.pots.some((p) => p.id === "tatil" && !p.payment) && (
        <section className="blok">
          <h2>Kuralları dene</h2>
          <p className="soluk">Ajan kuralı aşmaya çalışırsa para çekilmeden durur.</p>
          <div className="dugmeler" style={{ marginTop: 10 }}>
            <form action={baskaPot}><input type="hidden" name="from" value="kulaklik" /><Gonder>Başka potun parasıyla öde</Gonder></form>
            <form action={sinirAsimi}><Gonder>Sınır üstü bilet al</Gonder></form>
          </div>
        </section>
      )}
    </div>
  );
}

const REHBER: Record<number, [string, string]> = {
  1: ["Başlayalım", "Soldaki telefonda “Rehberle gez”e bas ya da kendi hedefini yaz."],
  2: ["Para birikiyor", "Harcadıkça potun dolar. “1 ay ilerlet” ile zamanı hızlandır."],
  3: ["Ajan bir şey buldu", "Pot yetti. Ajanın seçimini incele; beğenirsen onayla."],
  4: ["Ödeme yapıldı", "Ürün geldiyse “Geldi”, sorun varsa “İade” de."],
  5: ["Hepsi tamam", "Yeni bir hedef yazabilir ya da baştan başlayabilirsin."],
};

export default async function Ana({ searchParams }: { searchParams: Promise<{ pot?: string; sekme?: string; gezi?: string }> }) {
  const sp = await searchParams;
  const state = await currentState();
  const a = adim(state);
  const gezi = sp.gezi === "1";
  const pot = sp.pot ? state.pots.find((p) => p.id === sp.pot) : undefined;
  const sekme = !state.pots.length ? "karsila" : sp.sekme === "gunluk" ? "gunluk" : pot ? "detay" : "ana";
  const bitti = state.month >= 11;
  const [rBaslik, rMetin] = REHBER[a];
  return (
    <div className="sahne">
      <div className="telefon">
        <div className="tel-ust">
          <span className="marka-k">PactPocket</span>
          {state.pots.length > 0 && <span className="ay">{monthName(state.month)}</span>}
        </div>
        {hasKey() && kotaDoldu() && (
          <p role="alert" className="uyari"><b>Yapay zekâ limiti doldu.</b> Site sahibine haber verin. Demo kural tabanlı sürüyor.</p>
        )}
        <div className="tel-govde">
          {sekme === "karsila" && <Karsilama />}
          {sekme === "ana" && <Potlarim state={state} gezi={gezi} />}
          {sekme === "detay" && pot && <PotDetay state={state} pot={pot} gezi={gezi} />}
          {sekme === "gunluk" && <Gunluk state={state} />}
        </div>
        {state.pots.length > 0 && (
          <nav className="tel-alt" aria-label="Menü">
            <Link href={gezi ? "/?gezi=1" : "/"} className={sekme === "ana" || sekme === "detay" ? "aktif" : ""}>Potlarım</Link>
            <Link href={gezi ? "/?sekme=gunluk&gezi=1" : "/?sekme=gunluk"} className={sekme === "gunluk" ? "aktif" : ""}>Ajan günlüğü</Link>
            {bitti ? <span className="ilerle pasif">Yıl bitti</span> : (
              <form action={ilerlet} className="ilerle"><Gonder className="birincil" bekleme="Ajanlar tarıyor…">1 ay ilerlet ›</Gonder></form>
            )}
          </nav>
        )}
      </div>

      <aside className="rehber" aria-label="Rehber">
        <Gezinti baslat={gezi} varsayilan={{ baslik: rBaslik, metin: rMetin }} />
        <p className="not">Bu demoda para, mağaza ve fiyatlar temsilidir; gerçek para hareketi yoktur.</p>
        <form action={sifirlaAction}><Gonder className="metin" bekleme="Sıfırlanıyor…">Baştan başla</Gonder></form>
      </aside>

      {state.flash && <p key={`${state.logs.length}-${state.flash.text}`} role="status" className={`mesaj ${state.flash.tone}`}>{state.flash.text}</p>}
    </div>
  );
}
