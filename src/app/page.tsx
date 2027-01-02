import Link from "next/link";
import type { ReactNode } from "react";
import {
  EN_COK_POT, SAMPLES, TOUR, doluMu, gecikme, olcutler, expired, forecast, history, monthName, offerById, reason, sinirDisiEnUcuz, zamanlama, tasarruf,
  type Log, type Pot, type State,
} from "../domain/engine.ts";
import { evlilikPlani, oneriler, profil } from "../domain/habits.ts";
import { tl } from "../domain/money.ts";
import { hasKey, kotaDoldu } from "../server/gemini.ts";
import { currentState } from "../server/visitor.ts";
import {
  baskaPot, dugunAyi, fiyatArtir, iade, ilerlet, kisisellestir, onayla, oneriAc, oneriEvet, oneriGizle, oneriSifirla, ornekYukle, sifirla, sinirAsimi, teslim, turAdimi, yetkiUzat,
} from "./actions.ts";
import { Bildirim } from "./bildirim.tsx";
import { FiyatGrafigi } from "./chart.tsx";
import { ADIMLAR } from "./gezinti.ts";
import { Gonder, IkiAdim } from "./parts.tsx";
import { Ayarlar, AylikSoru, Birlikte, Gecikme, Elenenler, Kalanlar, PotFormu } from "./pot-parcalari.tsx";

export const dynamic = "force-dynamic";

const ayAdi = (ay: number) => monthName(ay).split(" ")[0];
const hazirMi = (p: Pot) => !p.payment && p.pick !== undefined && p.balance >= (p.seen ?? Infinity);
/** Ödemesi yapılan pot tamamdır; harcanan para eksik birikim gibi görünmez. */
const doluluk = (p: Pot) => (p.payment ? 100 : Math.min(100, Math.round((p.balance / p.target) * 100)));
const TARZ_KISA = {
  tasarruflu: "Ajan seçim yaparken fiyata öncelik veriyor.",
  dengeli: "Ajan fiyat ile puanı dengeliyor.",
  konforlu: "Ajan puanı yüksek olana biraz daha pay veriyor.",
} as const;

type Adres = { pot?: string; sekme?: string; gezi?: string; tur?: string };
/** Gezinti sürerken adım numarası bütün bağlantılarda korunur. */
const adres = (gezi: number | null, a: Adres = {}) => {
  const q = new URLSearchParams(a as Record<string, string>);
  if (gezi !== null) q.set("gezi", String(gezi));
  return q.size ? `/?${q}` : "/";
};

function durumu(state: State, pot: Pot): { metin: string; ton: "vurgu" | "yesil" | "sari" | "" } {
  if (pot.payment) return pot.payment.status === "TESLIM" ? { metin: "Tamamlandı", ton: "yesil" } : { metin: "Teslim bekliyor", ton: "vurgu" };
  if (expired(state, pot)) return { metin: "Yetkisi bitti", ton: "" };
  if (hazirMi(pot)) return { metin: "Onayını bekliyor", ton: "vurgu" };
  if (pot.aylikOneri === undefined && gecikme(state, pot)) return { metin: "Yetişmeyebilir", ton: "sari" };
  return { metin: pot.pick ? "Ajan izliyor" : "Uygun ürün yok", ton: "" };
}

const IKON: Record<string, ReactNode> = {
  ajan: <><circle cx="11" cy="11" r="6" /><path d="M16 16l4 4" /></>,
  para: <path d="M12 20V4M6 10l6-6 6 6" />,
  guven: <path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z" />,
  sen: <><circle cx="12" cy="8" r="4" /><path d="M4 20c1-5 15-5 16 0" /></>,
  pot: <path d="M5 9h14v10H5zM8 9V6h8v3" />,
  iade: <path d="M9 7L4 12l5 5M4 12h11a5 5 0 0 1 0 8" />,
  onay: <path d="M5 12l5 5 9-10" />,
};
const Ikon = ({ ad }: { ad: string }) => <svg className="ikon" viewBox="0 0 24 24" aria-hidden>{IKON[ad]}</svg>;

function Halka({ oran, bitti }: { oran: number; bitti: boolean }) {
  const r = 22;
  const c = 2 * Math.PI * r;
  return (
    <svg className="halka" viewBox="0 0 56 56" role="img" aria-label={bitti ? "Ödemesi yapıldı" : `Hedefin yüzde ${oran} kadarı`}>
      <circle cx="28" cy="28" r={r} className="iz" />
      <circle cx="28" cy="28" r={r} className="dolu" strokeDasharray={`${(c * oran) / 100} ${c}`} transform="rotate(-90 28 28)" />
      <text x="28" y="32" textAnchor="middle">{bitti ? "✓" : `%${oran}`}</text>
    </svg>
  );
}

function Karsilama({ state }: { state: State }) {
  return (
    <div className="karsila">
      <section>
        <span className="rozet-ust">Paycell özellik fikri · prototip</span>
        <h1>Hedefin için biriktir.</h1>
        <p className="alt">Ajan arasın, ödemeyi sen onayla.</p>
        <ul className="uclu">
          <li><Ikon ad="pot" /><span><b>Pot</b>Her hedefin ayrı parası</span></li>
          <li><Ikon ad="ajan" /><span><b>Ajan</b>Tarar, eler, fiyatı izler</span></li>
          <li><Ikon ad="onay" /><span><b>Sen</b>Ödemeyi yalnızca sen onaylarsın</span></li>
        </ul>
      </section>
      <section className="basla">
        <form action={turAdimi}>
          <input type="hidden" name="adim" value="0" />
          <Gonder className="birincil buyuk tam" bekleme="Hazırlanıyor…">Rehberle gez</Gonder>
        </form>
        <form action={ornekYukle}>
          <input type="hidden" name="id" value="tatil" />
          <Gonder className="buyuk tam" bekleme="Yükleniyor…">Örnek pot ile dene</Gonder>
        </form>
        <PotFormu state={state} baslik="Ya da kendi hedefini yaz" />
      </section>
    </div>
  );
}

/** Gezinti sürüyorsa anlatım ve "İleri"; değilse tek cümlelik yönlendirme. */
function Rehber({ state, gezi, acikPot }: { state: State; gezi: number | null; acikPot?: string }) {
  if (gezi !== null) {
    const son = gezi === TOUR - 1;
    return (
      <aside className="rehber aktif" aria-label="Rehberli gezinti">
        <span className="sayac">{gezi + 1}/{TOUR}</span>
        <p>{ADIMLAR[gezi].metin}</p>
        <div className="dugmeler">
          {!son && <Link href="/" className="metin">Kapat</Link>}
          {son ? <Link href="/" className="dugme birincil">Bitir</Link> : (
            <form action={turAdimi}><input type="hidden" name="adim" value={gezi + 1} /><Gonder className="birincil" bekleme="Çalışıyor…">İleri ›</Gonder></form>
          )}
        </div>
      </aside>
    );
  }
  const hazir = state.pots.find(hazirMi);
  const yolda = state.pots.find((p) => p.payment?.status === "ODENDI");
  return (
    <aside className="rehber" aria-label="Sıradaki adım">
      <p>
        {yolda ? (yolda.id === acikPot ? "Ödeme yapıldı. Her şey yolundaysa aşağıda onayla, değilse iade iste."
          : <>Ödeme yapıldı. <Link href={adres(null, { pot: yolda.id })}>{yolda.name} potunda</Link> teslimi onayla ya da iade iste.</>)
          : hazir ? (hazir.id === acikPot ? "Pottaki para seçilen ürüne yetiyor. Beğenirsen aşağıda onayla."
            : <><Link href={adres(null, { pot: hazir.id })}>{hazir.name} potundaki</Link> para seçilen ürüne yetiyor. Bak, beğenirsen onayla.</>)
            : <>Harcadıkça potların dolar. “1 ay ilerlet” ile zamanı hızlandır.</>}
      </p>
      <form action={turAdimi}><input type="hidden" name="adim" value="0" /><Gonder className="metin" bekleme="Hazırlanıyor…">Rehberli gezintiyi başlat</Gonder></form>
      <form action={sifirla}><IkiAdim soru="Evet, hepsini sil">Baştan başla</IkiAdim></form>
    </aside>
  );
}

function Kisiler({ pot }: { pot: Pot }) {
  const uyeler = [...new Set(pot.ortak?.map((o) => o.uye))];
  if (!uyeler.length) return null;
  return <span className="kisiler" title={`Sen, ${uyeler.join(", ")}`}>{["Sen", ...uyeler].map((u) => <i key={u}>{u[0]}</i>)}<em>birlikte</em></span>;
}

function PotKarti({ state, pot, gezi }: { state: State; pot: Pot; gezi: number | null }) {
  const d = durumu(state, pot);
  const secim = pot.payment?.offerId ?? pot.pick;
  return (
    <Link href={adres(gezi, { pot: pot.id })} className={`kart-pot ${hazirMi(pot) ? "hazir" : ""}`}>
      <Halka oran={doluluk(pot)} bitti={Boolean(pot.payment)} />
      <div>
        <b>{pot.name}</b>
        <span className="tutar-kucuk">{tl(pot.balance)} <i>{pot.payment ? "potta kaldı" : `/ ${tl(pot.target)}`}</i></span>
        <span className="etiketler"><span className={`durum ${d.ton}`}>{d.metin === "Ajan izliyor" && <i className="nabiz" />}{d.metin}</span><Kisiler pot={pot} /></span>
        {secim && <span className="secim">{offerById(secim).title}{hazirMi(pot) && ` · ${tl(pot.seen!)}`}</span>}
      </div>
    </Link>
  );
}

/** Hesap hareketleri açıkta durur; bir öneriye yol açan satır işaretlenir. */
function Harcamalar({ state }: { state: State }) {
  if (!state.spends.length) {
    return (
      <section className="harcamalar">
        <h2>Harcamaların</h2>
        <p className="soluk">Henüz harcama yok. “1 ay ilerlet” dediğinde örnek bir aylık hesap hareketi gelir ve her harcamadan potlarına para ayrılır.</p>
      </section>
    );
  }
  const dayanak = new Set(oneriler(state).map((o) => o.shop));
  const toplam = state.spends.reduce((t, s) => t + s.saved, 0);
  return (
    <section className="harcamalar">
      <h2>{ayAdi(state.month)} harcamaların</h2>
      <p className="soluk kucuk">Demo için hazırlanmış örnek hesap hareketleri; sen eklemedin.</p>
      <table className="hareket">
        <thead><tr><th>Yer</th><th>Harcama</th><th>Potlara giden</th></tr></thead>
        <tbody>
          {state.spends.map((s, i) => (
            <tr key={i} className={dayanak.has(s.shop) ? "isaretli" : ""}>
              <td>{s.shop}{dayanak.has(s.shop) && <span className="isaret">öneri çıktı</span>}</td><td>{tl(s.amount)}</td><td>+{tl(s.saved)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr><td colSpan={2}>Harcamalardan</td><td>+{tl(toplam)}</td></tr>
          {state.aktarim ? <tr><td colSpan={2}>Düzenli aylık aktarım</td><td>+{tl(state.aktarim)}</td></tr> : null}
        </tfoot>
      </table>
    </section>
  );
}

/** Evlilik hazırlığı: bütün kalemler tek listede, açılanlar işaretli. Hiçbir pot kendiliğinden açılmaz. */
function EvlilikListesi({ state }: { state: State }) {
  const plan = evlilikPlani(state);
  const kalan = plan.filter((x) => !x.acildi);
  const yer = state.pots.length < EN_COK_POT;
  return (
    <div className="oneriler">
      <div className="plan-ust">
        <h3>Evlilik hazırlığı</h3>
        <span>{plan.length - kalan.length}/{plan.length} pot açıldı</span>
      </div>
      {kalan.length > 0 && state.month < 11 && (
        <form action={dugunAyi} className="dugun-ayi" key={state.olayAyi ?? "yok"}>
          <label htmlFor="dugun">Düğün ne zaman?</label>
          <select id="dugun" name="ay" defaultValue={state.olayAyi ?? ""}>
            <option value="">Belli değil</option>
            {Array.from({ length: 11 - state.month }, (_, k) => state.month + 1 + k).map((m) => <option key={m} value={m}>{monthName(m)}</option>)}
          </select>
          <Gonder bekleme="…">Hesapla</Gonder>
        </form>
      )}
      <ul className="plan">
        {plan.map((x) => (
          <li key={x.id}>
            <p><b>{x.baslik}</b>{x.acildi ? <span className="yesil">Potu açıldı</span> : <>{x.neden} <span className="plan-tutar">{tl(x.butce)} · ayda {tl(x.aylik)}</span></>}</p>
            {!x.acildi && (
              <div className="dugmeler">
                {yer && <form action={oneriAc}><input type="hidden" name="id" value={x.id} /><Gonder bekleme="Açılıyor…" ad={`Pot aç: ${x.baslik}`}>Pot aç</Gonder></form>}
                <form action={oneriGizle}><input type="hidden" name="id" value={x.id} /><Gonder className="metin" ad={`Listeden çıkar: ${x.baslik}`}>Çıkar</Gonder></form>
              </div>
            )}
          </li>
        ))}
      </ul>
      <p className="kucuk">{!kalan.length ? "Liste tamam. Başka bir kalem için aşağıya kendin yazabilirsin."
        : !yer ? "Pot yeri kalmadı. Yenisi için bir potu kapat."
          : <>Kalan {kalan.length} potu da açarsan ayda <b>{tl(kalan.reduce((t, x) => t + x.aylik, 0))}</b> daha aktarılır.</>}</p>
    </div>
  );
}

/** Harcamalardan çıkan öneriler; geniş ekranda harcama listesinin yanında durur. */
function Oneriler({ state }: { state: State }) {
  if (!state.spends.length) return null;
  const acik = state.kisisellestir !== false;
  const evlilik = acik && state.olay === "evlilik";
  const oneri = evlilik ? [] : oneriler(state);
  const p = profil(state);
  return (
    <section className="oneri-alani">
      {evlilik && <EvlilikListesi state={state} />}
      {oneri.length > 0 && (
        <div className="oneriler">
          <h3>Harcamalarına göre öneri</h3>
          {oneri.map((o) => (
            <div key={o.id} className="oneri-satir">
              <p><b>{o.baslik}</b>{o.neden}</p>
              <div className="dugmeler">
                {o.soru
                  ? <form action={oneriEvet}><Gonder>Evet</Gonder></form>
                  : <form action={oneriAc}><input type="hidden" name="id" value={o.id} /><Gonder bekleme="Açılıyor…" ad={`Pot aç: ${o.baslik}`}>Pot aç</Gonder></form>}
                <form action={oneriGizle}><input type="hidden" name="id" value={o.id} /><Gonder className="metin">{o.soru ? "Hayır" : "İstemiyorum"}</Gonder></form>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="tarz">
        <p>{acik ? <><b>Harcama tarzın {p.tarz}.</b> {TARZ_KISA[p.tarz]} Eczane gibi sağlık harcamalarından öneri çıkarılmaz.</> : "Harcama analizi kapalı. Ajan harcamalarına bakmıyor, öneri de çıkmıyor."}</p>
        <div className="dugmeler">
          <form action={kisisellestir}><Gonder className="metin" bekleme="…">{acik ? "Analizi kapat" : "Analizi aç"}</Gonder></form>
          {acik && (state.olay || state.onerilerGizli?.length) ? <form action={oneriSifirla}><Gonder className="metin" bekleme="…">Öneri kararlarımı geri al</Gonder></form> : null}
        </div>
      </div>
    </section>
  );
}

function Potlarim({ state, gezi }: { state: State; gezi: number | null }) {
  const bos = SAMPLES.filter((x) => !state.pots.some((p) => p.id === x.id));
  const t = tasarruf(state);
  return (
    <div className="iki-sutun">
      <div className="sol">
        <h1>Potlarım</h1>
        <div className="potlar">{state.pots.map((pot) => <PotKarti key={pot.id} state={state} pot={pot} gezi={gezi} />)}</div>
        {state.pots.filter((p) => p.aylikOneri !== undefined && !p.payment).map((pot) => <AylikSoru key={pot.id} state={state} pot={pot} />)}
        {t.toplam > 0 && (
          <p className="tasarruf"><b>{tl(t.toplam)} tasarruf</b>Ödediğin fiyat, ödemeden önceki 6 ayın ortalama fiyatından %{t.yuzde} düşük.</p>
        )}
        <Oneriler state={state} />
        <PotFormu state={state} baslik="Yeni pot: ne almak istiyorsun?" />
        {bos.length > 0 && (
          <div className="dugmeler">
            {bos.map((x) => <form key={x.id} action={ornekYukle}><input type="hidden" name="id" value={x.id} /><Gonder className="metin" bekleme="Ekleniyor…">+ Örnek: {x.name}</Gonder></form>)}
          </div>
        )}
      </div>
      <Harcamalar state={state} />
    </div>
  );
}

function PotDetay({ state, pot, gezi }: { state: State; pot: Pot; gezi: number | null }) {
  const offer = pot.pick ? offerById(pot.pick) : undefined;
  const paid = pot.payment ? offerById(pot.payment.offerId) : undefined;
  const hazir = hazirMi(pot);
  const hidden = <input type="hidden" name="potId" value={pot.id} />;
  // Gerekçe, yazıldığı andaki fiyata dayanır; fiyat değiştiyse kural tabanlı gerekçe gösterilir.
  const modelNote = pot.note && pot.note.offerId === pot.pick && pot.note.price === pot.seen ? pot.note.text : undefined;
  const d = durumu(state, pot);
  const zaman = hazir ? zamanlama(state, pot) : null;
  const uyari = zaman?.bekle ? zaman.metin : null;
  const enUcuz = !offer && !paid ? sinirDisiEnUcuz(state, pot) : undefined;
  return (
    <>
      <Link href={adres(gezi)} className="geri">‹ Potlarım</Link>
      <header className="detay-ust">
        <Halka oran={doluluk(pot)} bitti={Boolean(pot.payment)} />
        <div><h1>{pot.name}</h1><p className="soluk">“{pot.wish}”</p>{!pot.payment && <p className="aradigi"><b>Aradığı:</b> {olcutler(pot).join(" · ")}</p>}</div>
        <div className="bakiye">
          <p className="tutar">{tl(pot.balance)} <span>{pot.payment ? "potta kaldı" : `/ ${tl(pot.target)}`}</span></p>
          <p><span className={`durum ${d.ton}`}>{d.metin}</span> {!pot.payment && <span className="soluk kucuk">{hazir ? `${tl(pot.seen!)} tutan seçime yetiyor` : doluMu(pot) ? "Pot doldu, artık para eklenmiyor" : forecast(state, pot)}</span>}</p>
        </div>
      </header>
      <div className="iki-sutun">
        <div className="sol">
          {pot.aylikOneri !== undefined && !pot.payment && <AylikSoru state={state} pot={pot} />}
          {paid && pot.payment ? (
            <section className="secilen">
              <span className="etiket">{pot.payment.status === "TESLIM" ? "Teslim alındı" : "Ödendi"}</span>
              <div className="secilen-baslik"><h2>{paid.title}</h2><span className="fiyat">{tl(pot.payment.amount)}</span></div>
              <p className="soluk">{paid.seller} · yalnızca bu potun parasıyla ödendi</p>
              {pot.payment.status === "ODENDI" && (
                <div className="dugmeler">
                  <form action={teslim}>{hidden}<Gonder className="birincil" bekleme="Kaydediliyor…">{pot.category === "ucus" ? "Biletim geldi, sorun yok" : "Geldi, sorun yok"}</Gonder></form>
                  <form action={iade}>{hidden}<Gonder bekleme="İade ediliyor…">Sorun var, iade iste</Gonder></form>
                </div>
              )}
            </section>
          ) : expired(state, pot) ? (
            <section className="secilen">
              <h2>Ajanın yetkisi bitti</h2>
              <p className="soluk">Yenilemezsen ajan aramaz ve ödeme yapılamaz.</p>
              <form action={yetkiUzat}>{hidden}<Gonder className="birincil">Yetkiyi 3 ay uzat</Gonder></form>
            </section>
          ) : offer ? (
            <>
              <section className="secilen">
                <span className="etiket">{pot.secim === offer.id ? "Senin seçimin" : "Ajanın seçimi"}</span>
                <div className="secilen-baslik"><h2>{offer.title}</h2><span className="fiyat">{tl(pot.seen!)}</span></div>
                <p className="soluk">{offer.seller} · Paycell anlaşmalı satıcı (temsili)</p>
                <p className="gerekce"><b>Neden bu?</b> {modelNote ?? reason(state, pot)}{modelNote && <small>Bu açıklamayı yapay zeka yazdı.</small>}</p>
                {pot.degisim?.ay === state.month && <p className="degisim"><b>Seçimimi değiştirdim.</b> {pot.degisim.metin}</p>}
                {zaman && <p className={zaman.bekle ? "bekle" : "bekle uygun"}><b>{zaman.bekle ? "Şimdi almamanı öneririm." : "Fiyat şu an iyi görünüyor."}</b> {zaman.metin}</p>}
                {hazir ? (
                  <div className="dugmeler">
                    <form action={onayla} className="onay">
                      {hidden}
                      <input type="hidden" name="offerId" value={offer.id} />
                      <input type="hidden" name="seen" value={pot.seen} />
                      <Gonder className={uyari ? "buyuk" : "birincil buyuk"} bekleme="Ödeniyor…">{uyari ? "Yine de onayla" : "Onayla"} ve öde · {tl(pot.seen!)}</Gonder>
                    </form>
                    <form action={fiyatArtir}>{hidden}<Gonder className="metin">Demo: satıcı fiyatı artırsın</Gonder></form>
                  </div>
                ) : <p className="eksik">{tl(pot.seen! - pot.balance)} daha birikince onayına sunacak.</p>}
                {pot.aylikOneri === undefined && <Gecikme state={state} pot={pot} />}
              </section>
              <Kalanlar state={state} pot={pot} />
            </>
          ) : (
            <section className="secilen">
              <h2>Uygun ürün bulunamadı</h2>
              <p className="soluk">{enUcuz
                ? `İsteğine uyan en ucuz seçenek ${tl(enUcuz)}, ajanın sınırı ${tl(pot.limit)}. “Ajanın yetkisi” bölümünden sınırı artırabilir ya da fiyatın düşmesini bekleyebilirsin.`
                : "İsteğine uyan seçenek şu an yok. Ajan her ay yeniden bakıyor."}</p>
              <Elenenler state={state} pot={pot} />
            </section>
          )}
        </div>
        <div className="sag-sutun">
          {!pot.payment && <Birlikte pot={pot} />}
          {offer && !paid && <section><FiyatGrafigi points={history(state, offer.id)} /></section>}
          <Ayarlar state={state} pot={pot} />
        </div>
      </div>
    </>
  );
}

type Tur = "ajan" | "para" | "guven" | "sen";
const TUR_ADI: Record<Tur, string> = { ajan: "Ajan", para: "Para", guven: "Güvenlik", sen: "Sen" };
function turu(l: Log): Tur {
  if (l.decision === "IZIN" || l.actor === "Birikim" || l.actor === "Ödeme") return "para";
  if (l.actor === "Kural motoru") return "guven";
  return l.actor === "Kullanıcı" ? "sen" : "ajan";
}

/** Tarama kayıtları her ay tekrarlandığı için tek kalıba indirilir: kaç seçenek uydu, en iyisi ne. */
function Olay({ l }: { l: Log }) {
  const t = turu(l);
  const baslik = l.funnel ? (l.funnel.kaldi ? `${l.funnel.baktim} seçenekten ${l.funnel.kaldi} tanesi uydu` : "Uygun ürün bulamadı") : l.text;
  return (
    <li className={`olay ${t}`}>
      <Ikon ad={l.text.includes("iade edildi") ? "iade" : t} />
      <div>
        <p className="olay-baslik"><span className="gizli">{TUR_ADI[t]}: </span>{baslik}</p>
        {l.lines?.[0] && <p className="soluk">{l.lines[0]}</p>}
      </div>
      <span className="olay-pot">{l.pot}</span>
    </li>
  );
}

function Gunluk({ state, gezi, secili }: { state: State; gezi: number | null; secili?: string }) {
  const sayi = (t: Tur) => state.logs.filter((l) => turu(l) === t).length;
  const liste = state.logs.filter((l) => !secili || turu(l) === secili).slice(0, 40);
  const aylar = [...new Set(liste.map((l) => l.month))];
  return (
    <div className="iki-sutun">
      <div className="sol">
        <h1>Ajan günlüğü</h1>
        <nav className="suzgec" aria-label="Kayıt türü">
          <Link href={adres(gezi, { sekme: "gunluk" })} aria-current={secili ? undefined : "true"}>Hepsi</Link>
          {(Object.keys(TUR_ADI) as Tur[]).map((t) => (
            <Link key={t} href={adres(gezi, { sekme: "gunluk", tur: t })} className={t} aria-current={secili === t ? "true" : undefined}><Ikon ad={t} />{TUR_ADI[t]} <small>{sayi(t)}</small></Link>
          ))}
        </nav>
        {!liste.length && <p className="soluk">Bu türde kayıt yok.</p>}
        {aylar.map((ay) => (
          <section key={ay} className="ay-grup">
            <h2>{monthName(ay)}</h2>
            <ol>{liste.filter((l) => l.month === ay).map((l, i) => <Olay key={i} l={l} />)}</ol>
          </section>
        ))}
      </div>
      <div className="sag-sutun">
        {state.pots.some((p) => p.id === "tatil" && !p.payment) && (
          <section>
            <h2>Kuralları dene</h2>
            <p className="soluk">Ajanı kural dışına çıkarmayı dene. Para çekilmeden durdurulur.</p>
            <div className="dugmeler">
              {state.pots.some((p) => p.id === "kulaklik") && <form action={baskaPot}><input type="hidden" name="from" value="kulaklik" /><Gonder>Başka potun parasıyla öde</Gonder></form>}
              <form action={sinirAsimi}><Gonder>Sınırın üstünde bilet al</Gonder></form>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

export default async function Ana({ searchParams }: { searchParams: Promise<Adres> }) {
  const sp = await searchParams;
  const state = await currentState();
  const bos = !state.pots.length;
  const no = Number(sp.gezi);
  const gezi = sp.gezi && !bos && Number.isInteger(no) && no >= 0 && no < TOUR ? no : null;
  const pot = sp.pot ? state.pots.find((p) => p.id === sp.pot) : undefined;
  const gunluk = sp.sekme === "gunluk";
  const bekleyen = state.pots.some((p) => hazirMi(p) || p.payment?.status === "ODENDI");
  return (
    <>
      <header className="ust">
        <div className="ust-ic">
          <Link href={adres(gezi)} className="marka">PactPocket</Link>
          {!bos && (
            <>
              <nav aria-label="Menü">
                <Link href={adres(gezi)} aria-current={gunluk ? undefined : "page"}>Potlarım</Link>
                <Link href={adres(gezi, { sekme: "gunluk" })} aria-current={gunluk ? "page" : undefined}>Ajan günlüğü</Link>
              </nav>
              <div className="zaman">
                <span className="ay">{monthName(state.month)}</span>
                {state.month >= 11 ? <span className="soluk kucuk">Yıl bitti</span> : <form action={ilerlet}><Gonder className={gezi === null && !bekleyen ? "birincil" : ""} bekleme="Ajanlar tarıyor…">1 ay ilerlet ›</Gonder></form>}
              </div>
            </>
          )}
        </div>
        <div className="serit">
          {!bos && <Rehber state={state} gezi={gezi} acikPot={pot?.id} />}
          {/* Gezintinin kendi cümlesi varken olağan bildirim tekrar olur; uyarılar yine görünür. */}
          {/* Duyuru alanı hep sayfada durur; ekran okuyucu yeni metni böylece okur. */}
          <div role="status">
            {state.flash && !(gezi !== null && state.flash.tone === "tamam") && <Bildirim key={`${state.logs.length}-${state.month}-${state.flash.text}`} ton={state.flash.tone} metin={state.flash.text} />}
          </div>
        </div>
      </header>
      <main>
        {hasKey() && kotaDoldu() && (
          <p role="alert" className="uyari"><b>Yapay zeka limiti doldu.</b> Site sahibine haber verin. Demo kural tabanlı sürüyor.</p>
        )}
        {bos ? <Karsilama state={state} />
          : gunluk ? <Gunluk state={state} gezi={gezi} secili={sp.tur && sp.tur in TUR_ADI ? sp.tur : undefined} />
            : pot ? <PotDetay state={state} pot={pot} gezi={gezi} />
              : <Potlarim state={state} gezi={gezi} />}
      </main>
    </>
  );
}
