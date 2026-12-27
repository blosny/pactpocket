import assert from "node:assert/strict";
import { test } from "node:test";
import { addSample, advance, aileKatki, blankState, createPot, initialState, pay, removePot, scan } from "../src/domain/engine.ts";
import { coz, EN_COK_PARCA, kodla } from "../src/server/durum.ts";

const gecir = <T>(s: T) => JSON.parse(JSON.stringify(s)) as T;

test("durum: çereze yazılıp okununca aynı kalır", () => {
  const s = initialState();
  for (let i = 0; i < 3; i++) advance(s);
  pay(s, "tatil", s.pots[0].pick!, s.pots[0].seen!);
  const parcalar = kodla(s);
  assert.ok(parcalar.every((p) => p.length <= 3500 && /^[\w-]+$/.test(p)));
  assert.deepEqual(coz(parcalar), gecir(s));
});

test("durum: bozuk, eksik veya eski çerez boş sayılır, hata vermez", () => {
  const p = kodla(initialState());
  for (const kotu of [[], ["abc"], ["00000000-0000-4000-8000-000000000000"], [p[0].slice(0, 200)], [p[0].slice(5)]]) assert.equal(coz(kotu), null);
});

test("durum: en yoğun kullanımda da sığar; potlar ve para korunur", () => {
  // Az sıkışan, her seferinde farklı metin: gerçek cümlelerden daha zorlu.
  let n = 7;
  const metin = (uz: number) => Array.from({ length: uz }, () => "abcçdefgğhıijklmnoöprsştuüvyz 0123456789"[(n = (n * 48271) % 2147483647) % 40]).join("");
  const s = blankState();
  addSample(s, "tatil");
  addSample(s, "kulaklik");
  for (let i = 0; i < 4; i++) createPot(s, `telefon ${metin(290)}`, {}, 2_000_000);
  for (let ay = 0; ay < 11; ay++) {
    advance(s);
    for (const p of s.pots) {
      p.note = { offerId: p.pick ?? "u1", price: 1, text: metin(300) };
      for (let k = 0; k < 10; k++) { try { aileKatki(s, p.id, ["Anne", "Baba"][k % 2], 10_000); } catch { /* sınır */ } }
      s.logs.unshift({ month: s.month, pot: p.name, actor: "Ajan", text: "açıkladı", lines: [metin(300)] });
      scan(s, p);
    }
  }
  const parcalar = kodla(s);
  const d = coz(parcalar)!;
  assert.ok(parcalar.length <= EN_COK_PARCA);
  assert.deepEqual(d.pots, gecir(s).pots);
  assert.ok(d.logs.length > 5);
  removePot(d, d.pots[2].id);
});
