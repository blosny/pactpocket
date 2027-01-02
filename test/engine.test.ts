import assert from "node:assert/strict";
import { test } from "node:test";
import { profil } from "../src/domain/habits.ts";
import { scan, addSample, addSamples, blankState, amountOf, categoryOf, bestValue, candidates, createPot, history, reason, removePot, tourStep, TOUR, advance, currentPrice, initialState, pay, potById, raisePrice, settle, violation, offerById, type State } from "../src/domain/engine.ts";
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
    if (i === 5) assert.equal(s.flash?.tone, "sor");
    if (i === 6) assert.equal(tatil(s).payment?.status, "ODENDI");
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

test("pot önerisi: harcamaya dayanır, kapatılabilir, zaten olan potu önermez", async () => {
  const { oneriler } = await import("../src/domain/habits.ts");
  const s = initialState();
  assert.equal(oneriler(s).length, 0);
  for (let i = 0; i < 3; i++) advance(s);
  const soru = oneriler(s)[0];
  assert.ok(soru.soru && !soru.pot, "yaşam olayı varsayılmaz, sorulur ve pot açmaz");
  assert.ok(s.gecmis!.some((h) => h.shop === soru.shop), "dayandığı harcama listede var");
  assert.ok(oneriler(s).filter((o) => !o.soru).every((o) => !/düğün|nişan|evlilik|balayı/i.test(o.baslik + o.neden)));

  s.olay = "evlilik";
  createPot(s, "Mutfak robotu, 7.000 TL");
  assert.ok(oneriler(s).every((o) => o.id !== "robot"), "mutfak robotu potu varken yeniden önerilmez");
  const ilk = oneriler(s).map((o) => o.id);
  createPot(s, oneriler(s)[0].pot!.wish, oneriler(s)[0].pot!.criteria);
  assert.notDeepEqual(oneriler(s).map((o) => o.id), ilk, "pot açılınca sıradaki öneri gelir");

  s.olay = undefined;
  s.onerilerGizli = ["evlilik"];
  assert.ok(!oneriler(s).some((o) => o.id === "evlilik"));
  s.kisisellestir = false;
  assert.equal(oneriler(s).length, 0);
});

test("bütçe söylenmezse pot açılmaz, sorulur; katalogda olmayan ürün açıkça söylenir", async () => {
  const { taslakCikar } = await import("../src/domain/engine.ts");
  const s = blankState();
  assert.throws(() => createPot(s, "Mutfak robotu"), /Bütçe/);
  const t = taslakCikar(s, "mutfak robotu");
  assert.equal(t.ad, "Mutfak robotu");
  assert.ok(t.oneriler!.every((n) => n >= t.enAz!));
  assert.equal(taslakCikar(s, "çamaşır askısı").ad, undefined);
  const tost = createPot(s, "tost makinesi", {}, 300_000);
  assert.equal(tost.name, "Tost makinesi");
  assert.ok(tost.pick && candidates(s, tost).every((o) => o.tur === "tost makinesi"));
});

test("pot kapatılıp yenisi açılınca kimlikler çakışmaz", () => {
  const s = blankState();
  const a = createPot(s, "Telefon, 15.000 TL");
  createPot(s, "Bisiklet, 9.000 TL");
  removePot(s, a.id);
  createPot(s, "Tost makinesi, 3.000 TL");
  assert.equal(new Set(s.pots.map((p) => p.id)).size, s.pots.length);
});

test("gezinti, kullanıcı arada ne yaparsa yapsın çökmez ve özel potu korur", () => {
  const karistir: ((s: State) => void)[] = [
    (s) => { if (s.month < 11) advance(s); },
    (s) => { for (let i = 0; i < 8 && s.month < 11; i++) advance(s); },
    (s) => { const p = tatil(s); if (p.pick) pay(s, "tatil", p.pick, p.seen!); },
    (s) => { if (tatil(s).payment?.status === "ODENDI") settle(s, "tatil", "IADE"); },
    (s) => { if (tatil(s).payment?.status === "ODENDI") settle(s, "tatil", "TESLIM"); },
    (s) => { if (tatil(s).pick) raisePrice(s, "tatil"); },
    (s) => { s.pots = s.pots.filter((p) => p.id !== "tatil"); },
  ];
  for (const boz of karistir) {
    for (let nerede = 0; nerede < TOUR - 1; nerede++) {
      let s = tourStep(blankState(), 0);
      createPot(s, "Tost makinesi, 3.000 TL");
      for (let i = 1; i < TOUR; i++) {
        if (i - 1 === nerede) boz(s);
        s = tourStep(s, i);
        assert.ok(s.pots.some((p) => p.name === "Tost makinesi"));
        if (i === 6) assert.equal(tatil(s).payment?.status, "ODENDI");
      }
      assert.equal(s.flash?.tone, "red");
    }
  }
});

test("birikim oranı harcama aralığına göre çalışır: 100 TL harcamada %10 → 10 TL", async () => {
  const { tierSaving, VARSAYILAN_ORANLAR } = await import("../src/domain/savings.ts");
  assert.equal(tierSaving(10_000, VARSAYILAN_ORANLAR), 1_000);
  assert.equal(tierSaving(30_000, VARSAYILAN_ORANLAR), 1_500);
  assert.equal(tierSaving(200_000, VARSAYILAN_ORANLAR), 4_000);
});

test("tasarruf: önceki 6 ayın ortalamasına göre hesaplanır, ay geçince değişmez, pahalı ödeme düşülür", async () => {
  const { tasarruf } = await import("../src/domain/engine.ts");
  const s = initialState();
  assert.equal(tasarruf(s).adet, 0);
  for (let i = 0; i < 3; i++) advance(s);
  const pot = s.pots.find((p) => p.id === "tatil")!;
  pay(s, pot.id, pot.pick!, pot.seen!);
  const t = tasarruf(s);
  assert.equal(t.adet, 1);
  const { priceAt } = await import("../src/domain/catalog.ts");
  const { offerId, amount } = pot.payment!;
  const ay = s.month;
  const ortalama = Math.round([6, 5, 4, 3, 2, 1].reduce((a, n) => a + priceAt(offerById(offerId), ay - n), 0) / 6);
  assert.equal(t.toplam, ortalama - amount);
  s.month += 2;
  assert.deepEqual(tasarruf(s), t);
  pot.payment!.amount = ortalama + 5_000;
  assert.equal(tasarruf(s).toplam, -5_000);
});

test("birikim yöntemi seçilebilir: küsurat modu yukarı yuvarlar, oran modu aralığa bakar", async () => {
  const { potaGiden } = await import("../src/domain/engine.ts");
  const s = initialState();
  const pot = s.pots[1];
  assert.equal(potaGiden(pot, 10_000), 1_000, "oran: 100 TL → %10");
  pot.mode = "kusurat";
  assert.equal(potaGiden(pot, 9_650), 350, "küsurat: 96,50 → 100 TL, fark 3,50");
});

test("ortak pot: aile transferi yalnızca o potun bakiyesine eklenir; uyarı kural tabanlı", async () => {
  const { aileKatki, bekle } = await import("../src/domain/engine.ts");
  const s = initialState();
  const pot = s.pots[0];
  const once = pot.balance, diger = s.pots[1].balance;
  aileKatki(s, pot.id, "Anne", 50_000);
  assert.equal(pot.balance, once + 50_000);
  assert.equal(s.pots[1].balance, diger);
  assert.equal(pot.ortak?.length, 1);
  assert.throws(() => aileKatki(s, pot.id, "Yabancı", 50_000));
  assert.throws(() => aileKatki(s, pot.id, "Baba", 1));
  assert.ok(bekle(s, pot) === null || typeof bekle(s, pot) === "string");
});

test("tutar günlük dille okunur; okunamayan tutar sessizce geçilmez", async () => {
  const { butceOku } = await import("../src/domain/engine.ts");
  const { toKurus } = await import("../src/domain/money.ts");
  assert.equal(butceOku("telefon alcam, 20 bini geçmesin").tutar, 2_000_000);
  assert.equal(butceOku("tost makinesi 3000").tutar, 300_000);
  assert.equal(butceOku("tost makinesi 2.500,50 TL").tutar, 250_050);
  assert.equal(butceOku("kulaklık 2.000-3.000 TL").tutar, 300_000);
  assert.equal(butceOku("3 bin TL", true).tutar, 300_000);
  assert.deepEqual(butceOku("256 GB telefon, 2027 yazında"), {});
  for (const x of ["tost makinesi -500 TL", "telefon 1 milyon TL"]) assert.ok(butceOku(x).hata, x);
  for (const x of ["0", "abc"]) assert.ok(butceOku(x, true).hata, x);
  assert.equal(toKurus("2.500,50 TL"), 250_050);
  assert.equal(toKurus("12.50"), 1_250);
});

test("kullanıcı listeden kendi seçer; ay geçse de korunur, uygun olmayan seçilemez", async () => {
  const { urunSec } = await import("../src/domain/engine.ts");
  const s = blankState();
  const p = createPot(s, "Telefon, 20 bini geçmesin");
  const diger = candidates(s, p).find((o) => o.id !== p.pick)!;
  urunSec(s, p.id, diger.id);
  advance(s);
  assert.equal(p.pick, diger.id);
  assert.throws(() => urunSec(s, p.id, "e1"));
  urunSec(s, p.id);
  assert.equal(p.secim, undefined);
});

test("pot sınırında birikim durur; iade edilen ürün yeniden önerilmez", () => {
  const s = initialState();
  for (let i = 0; i < 11; i++) advance(s);
  for (const p of s.pots) assert.ok(p.balance <= Math.max(p.target, p.limit), p.name);
  const r = hazir();
  const alinan = tatil(r).pick!;
  onayla(r);
  settle(r, "tatil", "IADE");
  assert.notEqual(tatil(r).pick, alinan);
});

test("gezintide geri dönüp ilerlemek fiyatı ikinci kez artırmaz", () => {
  let s = blankState();
  for (let i = 0; i <= 4; i++) s = tourStep(s, i);
  s = tourStep(s, 4);
  s = tourStep(s, 4);
  assert.equal(currentPrice(s, tatil(s).pick!) - tatil(s).seen!, 25_000);
});

test("evlilik listesi: evet denmeden boş, açılan işaretlenir, düğün ayına yetişir", async () => {
  const { evlilikPlani } = await import("../src/domain/habits.ts");
  const s = initialState();
  advance(s);
  assert.equal(evlilikPlani(s).length, 0);
  s.olay = "evlilik";
  const once = evlilikPlani(s);
  assert.equal(once.length, 5);
  s.olayAyi = 5;
  const robot = evlilikPlani(s).find((x) => x.id === "robot")!;
  assert.ok(robot.aylik * (5 - s.month) >= robot.butce);
  createPot(s, "Mutfak robotu, 7.000 TL", { tur: "robot" }, undefined, robot.hedefAy);
  const sonra = evlilikPlani(s);
  assert.equal(sonra.length, 5);
  s.olayAyi = 8;
  assert.ok(!evlilikPlani(s).some((x) => x.id === "balayi"), "Haziran uçuşu Eylül düğününe önerilmez");
  assert.deepEqual(sonra.filter((x) => x.acildi).map((x) => x.id), ["robot"]);
});

test("fiyatı artıp kötüleşen seçim savunulmaz, daha iyisi söylenir", () => {
  const s = initialState();
  const p = tatil(s);
  p.pick = "u1";
  s.overrides.u1 = currentPrice(s, "u3") + 10_000;
  p.seen = s.overrides.u1;
  const g = reason(s, p);
  assert.match(g, /daha ucuz ve puanı/);
  assert.doesNotMatch(g, /pahalı ama|yalnızca/);
});

test("rehberli gezinti baştan başlatılınca kullanıcının açtığı pot silinmez, adlar karışmaz", () => {
  let s = blankState();
  createPot(s, "kulaklık 3000");
  s = tourStep(s, 0);
  assert.equal(s.pots.filter((p) => p.custom).length, 1);
  assert.equal(new Set(s.pots.map((p) => p.name)).size, 3);
  for (let i = 1; i < TOUR; i++) s = tourStep(s, i);
  assert.equal(s.pots.filter((p) => p.custom).length, 1);
});

test("fiyat ajanın sınırını aşınca ödeme durur ve o seçenek onay beklemez", () => {
  const s = hazir();
  const eski = tatil(s).pick!;
  const para = tatil(s).balance;
  while (currentPrice(s, eski) <= tatil(s).limit) raisePrice(s, "tatil");
  assert.equal(onayla(s), "RED");
  assert.equal(tatil(s).balance, para);
  assert.notEqual(tatil(s).pick, eski);
  assert.equal(s.flash?.tone, "red");
});

test("örnek pot da pot sınırına uyar", () => {
  const s = blankState();
  for (let i = 0; i < 6; i++) createPot(s, "telefon 20000");
  assert.throws(() => addSample(s, "tatil"), /en fazla 6/);
});

test("örnek potlar boş başlar", () => {
  assert.ok(initialState().pots.every((p) => p.balance === 0));
});

test("zamanlama: fiyat son 6 ayın en düşüğünden %8 yüksekse beklemeyi önerir, geleceği bildiğini söylemez", async () => {
  const { zamanlama } = await import("../src/domain/engine.ts");
  const s = hazir();
  const pot = tatil(s);
  const dusuk = Math.min(...history(s, pot.pick!).slice(0, -1).map((h) => h.price));
  s.overrides[pot.pick!] = Math.ceil(dusuk * 1.08);
  assert.equal(zamanlama(s, pot)!.bekle, true);
  s.overrides[pot.pick!] = Math.ceil(dusuk * 1.05);
  const uygun = zamanlama(s, pot)!;
  assert.equal(uygun.bekle, false);
  assert.match(uygun.metin, /yarının fiyatını bilemez/);
});

test("gerekçe: garanti ancak gerçekten uzunsa artı sayılır, kısaysa söylenir", async () => {
  const { garantiAy } = await import("../src/domain/engine.ts");
  const s = blankState();
  const p = createPot(s, "Telefon, 15.000 TL");
  p.pick = "t3"; // 1 yıl garanti; en ucuz olan t1'de 2 yıl
  p.seen = currentPrice(s, "t3");
  assert.doesNotMatch(reason(s, p), /fazladan/);
  assert.match(reason(s, p), /Garantisi daha kısa: 1 yıl \(ucuz olanın 2 yıl\)/);
  assert.equal(garantiAy(offerById("e7")), 6);
  assert.equal(garantiAy(offerById("b2")), 60);
});

test("ajan küçük fark için seçim değiştirmez; değiştirirse nedenini yazar", () => {
  const s = blankState();
  const p = createPot(s, "Telefon, 25.000 TL");
  let degisim = 0;
  for (let i = 0; i < 6; i++) {
    const once = p.pick;
    advance(s);
    if (p.pick === once) { assert.equal(p.degisim, undefined); continue; }
    degisim++;
    assert.match(p.degisim!.metin, /Önceki seçimim/);
    assert.ok(s.logs.some((l) => l.text.startsWith("Seçimimi değiştirdim")));
  }
  assert.ok(degisim <= 2, `${degisim} kez değişti`);
});

test("kullanıcı seçimi ajana geri bırakınca ajan baştan seçer", async () => {
  const { urunSec } = await import("../src/domain/engine.ts");
  const s = blankState();
  const p = createPot(s, "Telefon, 25.000 TL");
  const ajanin = p.pick;
  urunSec(s, p.id, "t4");
  assert.equal(p.pick, "t4");
  urunSec(s, p.id);
  assert.equal(p.pick, ajanin);
  assert.equal(p.degisim, undefined);
});

test("düzenli aktarım onaysız başlamaz; evet denince önerilen tutar uygulanır", async () => {
  const { aylikKarar } = await import("../src/domain/engine.ts");
  const s = blankState();
  const p = createPot(s, "Telefon, 15.000 TL");
  assert.equal(p.monthly, 0);
  assert.ok(p.aylikOneri! > 0);
  advance(s);
  assert.equal(s.aktarim, 0);
  const oneri = p.aylikOneri!;
  aylikKarar(s, p.id, oneri);
  assert.equal(p.aylikOneri, undefined);
  advance(s);
  assert.equal(s.aktarim, oneri);
  assert.throws(() => aylikKarar(s, p.id, -1));
});

test("para uçuşa yetişmeyecekse uyarır; önerilen tutarla gerçekten yetişir", async () => {
  const { aylikKarar, gecikme } = await import("../src/domain/engine.ts");
  const kur = () => { const s = blankState(); return { s, p: createPot(s, "Haziranda Antalya uçak bileti, 3.000 TL", { destination: "Antalya", dateFrom: "2027-06-01", dateTo: "2027-06-30" }) }; };
  const a = kur();
  aylikKarar(a.s, a.p.id, 0);
  const g = gecikme(a.s, a.p)!;
  assert.match(g.metin, /Uçuş Haziran 2027/);
  aylikKarar(a.s, a.p.id, g.aylik!);
  assert.equal(gecikme(a.s, a.p), null);
  const b = kur();
  aylikKarar(b.s, b.p.id, b.p.aylikOneri!);
  for (let i = 0; i < 5; i++) advance(b.s);
  assert.ok(b.p.balance >= b.p.seen!, "Haziran'da para bilete yeter");
});

test("yazıyla tutar okunur; para olmayan sayı sözleri tutar sanılmaz", async () => {
  const { butceOku } = await import("../src/domain/engine.ts");
  const beklenen: [string, number][] = [
    ["bisiklet alacam sekizbin lira", 800_000], ["telefon on beş bini geçmesin", 1_500_000], ["tost makinesi iki bin beş yüz TL", 250_000],
    ["bin beş yüz liraya kulaklık", 150_000], ["telefon yüz elli bin", 15_000_000], ["tost makinesi iki buçuk bin lira", 250_000],
    ["8 bin beş yüz liraya bisiklet", 850_000], ["telefon 20 bini geçmesin", 2_000_000], ["telefon 3,5 bin TL", 350_000], ["beş yüz lira", 50_000],
  ];
  for (const [c, k] of beklenen) assert.equal(butceOku(c).tutar, k, c);
  for (const c of ["bir kulaklık istiyorum", "iki kişi tatil", "on dilim tost makinesi", "altın sarısı telefon", "yüz havlusu"]) assert.deepEqual(butceOku(c), {}, c);
});
