import assert from "node:assert/strict";
import { test } from "node:test";
import { profil } from "../src/domain/habits.ts";
import { scan, addSamples, blankState, amountOf, categoryOf, bestValue, candidates, createPot, history, reason, removePot, tourStep, TOUR, advance, currentPrice, initialState, pay, potById, raisePrice, settle, violation, offerById, type State } from "../src/domain/engine.ts";
import { toKurus } from "../src/domain/money.ts";
import { percentOf, roundUp } from "../src/domain/savings.ts";

function hazir(): State {
  const s = initialState();
  for (let i = 0; i < 3; i++) advance(s);
  return s;
}
const tatil = (s: State) => potById(s, "tatil");
const onayla = (s: State) => pay(s, "tatil", tatil(s).pick!, tatil(s).seen!);

test("aylar ilerledikçe potlar dolar ve tatil potu alıma yeter", () => {
  const ilk = tatil(initialState()).balance;
  const s = hazir();
  assert.ok(tatil(s).balance > ilk);
  assert.ok(tatil(s).balance >= tatil(s).seen!);
});

test("ajanın seçtiği her seçenek ölçütlere uyar", () => {
  const s = hazir();
  for (const p of s.pots) assert.equal(violation(offerById(p.pick!), p.seen!, p), null);
});

test("onaylanan ödeme yalnızca o potu azaltır; ikinci kez çekilmez", () => {
  const s = hazir();
  const once = s.pots.map((p) => p.balance);
  const fiyat = tatil(s).seen!;
  assert.equal(onayla(s), "IZIN");
  assert.deepEqual(s.pots.map((p) => p.balance), [once[0] - fiyat, once[1], once[2]]);
  assert.equal(onayla(s), "RED");
  assert.equal(tatil(s).balance, once[0] - fiyat);
});

test("fiyat artarsa para çekilmez", () => {
  const s = hazir();
  const once = tatil(s).balance;
  raisePrice(s, "tatil");
  assert.equal(onayla(s), "YENIDEN_SOR");
  assert.equal(tatil(s).balance, once);
});

test("iade parayı pota döndürür", () => {
  const s = hazir();
  const once = tatil(s).balance;
  onayla(s);
  settle(s, "tatil", "IADE");
  assert.equal(tatil(s).balance, once);
  assert.equal(onayla(s), "IZIN"); // ajan yeniden sunabilir
});

test("başka potun parası ve yetki sınırı üstü engellenir", () => {
  const s = hazir();
  assert.equal(pay(s, "tatil", tatil(s).pick!, tatil(s).seen!, "kulaklik"), "RED");
  assert.equal(pay(s, "tatil", "u5", currentPrice(s, "u5")), "RED");
  assert.equal(tatil(s).payment, undefined);
});

test("küsurat, yüzde ve tutar çevirme", () => {
  assert.equal(roundUp(8750, 1000), 250);
  assert.equal(percentOf(8750, 5), 437);
  assert.equal(toKurus("12,50"), 1250);
  assert.throws(() => toKurus("-5"));
});

test("cümleden pot: kategori ve tutar kodla okunur", () => {
  const s = initialState();
  const pot = createPot(s, "Yazın bisiklet almak istiyorum, 8.000 TL", { electric: false });
  assert.equal(pot.category, "bisiklet");
  assert.equal(pot.target, 800_000);
  assert.equal(pot.limit, 800_000);
  assert.ok(candidates(s, pot).every((o) => !o.electric && currentPrice(s, o.id) <= pot.limit));
  assert.equal(amountOf("şarjı 30 saat gitsin"), undefined);
  assert.equal(amountOf("15 bin lira"), 1_500_000);
  assert.throws(() => createPot(s, "Bir at almak istiyorum"));
  removePot(s, pot.id);
  assert.equal(s.pots.length, 3);
  assert.throws(() => removePot(s, "tatil"));
});

test("ajan gerektiğinde daha pahalı ama daha iyi olanı seçer ve nedenini söyler", () => {
  const s = initialState();
  let fark = 0;
  for (let m = 0; m < 5; m++) {
    for (const p of s.pots) {
      const pick = bestValue(s, p);
      if (!pick || pick.id === candidates(s, p)[0].id) continue;
      p.pick = pick.id;
      assert.match(reason(s, p), /pahalı ama puanı|fiyatı da uygun/);
      fark++;
    }
    advance(s);
  }
  assert.ok(fark > 0);
  assert.equal(history(s, "e1").length, 7);
});

test("otomatik tur: eski fiyat durur, ödeme yapılır, iade döner, sınır engellenir", () => {
  let s = initialState();
  const kararlar: (string | undefined)[] = [];
  for (let i = 0; i < TOUR; i++) {
    s = tourStep(s, i);
    kararlar.push(s.logs.find((l) => l.decision)?.decision);
    if (i === 4) assert.equal(s.flash?.tone, "sor");
    if (i === 5) assert.equal(tatil(s).payment?.status, "ODENDI");
  }
  assert.equal(tatil(s).payment, undefined);
  assert.equal(kararlar.at(-1), "RED");
});

test("istemciden gelen sahte fiyat ve sunulmayan seçenek ödenemez", () => {
  const s = hazir();
  const once = tatil(s).balance;
  raisePrice(s, "tatil");
  assert.equal(pay(s, "tatil", tatil(s).pick!, 999_999_999), "YENIDEN_SOR");
  const diger = candidates(s, tatil(s)).find((o) => o.id !== tatil(s).pick)!;
  assert.equal(pay(s, "tatil", diger.id, currentPrice(s, diger.id)), "RED");
  assert.equal(tatil(s).balance, once);
  assert.equal(onayla(s), "IZIN");
});

test("kelime parçaları kategori sayılmaz", () => {
  assert.equal(categoryOf("Programlanabilir robot süpürge 9000 TL"), undefined);
  assert.equal(categoryOf("Gideri az bir araba"), undefined);
  assert.equal(categoryOf("Tasarım programı alacağım"), "abonelik");
  assert.equal(categoryOf("Haziranda İzmir'e gideyim"), "ucus");
});

test("site boş başlar; örnekler istenince yüklenir; potsuz ay ilerlemez", () => {
  const s = blankState();
  assert.equal(s.pots.length, 0);
  assert.throws(() => advance(s), /pot/);
  addSamples(s);
  assert.equal(s.pots.length, 3);
  addSamples(s);
  assert.equal(s.pots.length, 3);
  assert.ok(s.logs.some((l) => l.lines && l.more));
});

test("takip edilen fiyat düşünce akışa bildirim düşer", () => {
  const s = initialState();
  let dustu = false;
  for (let i = 0; i < 6; i++) { advance(s); dustu ||= s.logs.slice(0, 6).some((l) => l.text.startsWith("Fiyat düştü")); }
  assert.ok(dustu);
});

test("yetki süresi dolunca ajan durur, ödeme reddedilir, yenilenince sürer", () => {
  const s = initialState();
  for (let i = 0; i < 5; i++) advance(s);
  const p = potById(s, "tasarim");
  assert.equal(p.pick, undefined);
  assert.ok(s.logs.some((l) => l.text.includes("yetkisi bitti")));
  assert.equal(pay(s, "tasarim", "a1", 1_000_000), "RED");
  assert.equal(p.payment, undefined);
  p.until = 8;
  scan(s, p);
  assert.ok(p.pick);
});

test("alışkanlık: harcama tarzı çıkar, hassas harcama kullanılmaz ve kapatılabilir", () => {
  const s = initialState();
  assert.equal(profil(s).veriVar, false);
  advance(s); // kuyumcu harcaması gelir
  const p = profil(s);
  assert.equal(p.veriVar, true);
  assert.ok(p.kullanilmayan.some((k) => k.kategori === "takı"));
  assert.ok(!p.enCok || p.enCok.kategori !== "takı");
  assert.ok(s.logs.some((l) => l.text.includes("Kuyumcu") && l.text.includes("kullanmadım")));
  assert.ok(!s.logs.some((l) => /düğün|damatlık|gelinlik/i.test(l.text) && l.actor === "Ajan" && /öner/i.test(l.text) && !l.text.includes("kullanmadım")));
  const acikTolerans = p.tolerans;
  s.kisisellestir = false;
  assert.equal(profil(s).tolerans, 1.15);
  assert.ok(acikTolerans !== undefined);
});

test("pot önerisi: harcamadan çıkar, kapatılınca kaybolur, hassas harcamadan üretilmez", async () => {
  const { oneriler } = await import("../src/domain/habits.ts");
  const s = initialState();
  assert.equal(oneriler(s).length, 0);
  for (let i = 0; i < 3; i++) advance(s);
  const liste = oneriler(s);
  assert.ok(liste.some((o) => o.id === "bisiklet"));
  const olay = liste.find((o) => o.id === "evlilik");
  assert.ok(olay?.soru, "yaşam olayı kendiliğinden değil, soru olarak gelir");
  assert.ok(liste.filter((o) => !o.soru).every((o) => !/düğün|nişan|evlilik|takı|kuyumcu/i.test(o.baslik + o.neden)));
  const once = s.pots.length;
  for (const p of olay.potlar) createPot(s, p.wish, p.criteria);
  assert.equal(s.pots.length, once + 2);
  assert.ok(s.pots.some((p) => p.category === "mutfak"));
  s.kisisellestir = false;
  assert.equal(oneriler(s).length, 0);
  s.kisisellestir = undefined;
  s.onerilerGizli = ["bisiklet"];
  assert.ok(!oneriler(s).some((o) => o.id === "bisiklet"));
});
