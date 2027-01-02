import assert from "node:assert/strict";
import { test } from "node:test";
import { advance, initialState, potById } from "../src/domain/engine.ts";
import { advise, parseWish } from "../src/server/gemini.ts";

const yanit = (body: object) =>
  (async () => new Response(JSON.stringify({ steps: [{ type: "model_output", content: [{ type: "text", text: JSON.stringify(body) }] }] }))) as typeof fetch;

test("modelden gelen ölçütler süzülür; bütçe alanı yok sayılır", async () => {
  const pot = potById(initialState(), "tatil");
  const c = await parseWish(pot, "x", yanit({ destination: "İzmir", dateFrom: "yarın", limit: 999999999, morningOnly: "evet" }));
  assert.deepEqual(c, { destination: "İzmir" });
});

test("model listede olmayan seçeneği seçtiremez", async () => {
  const s = initialState();
  for (let i = 0; i < 3; i++) advance(s);
  const pot = potById(s, "tatil");
  const once = pot.pick;
  await advise(s, pot, yanit({ offerId: "u5", reason: "en pahalısı" }));
  assert.equal(pot.pick, once);
  assert.equal(pot.note, undefined);
});

test("model meşgulse sıradaki denenir; anahtar hatasında denenmez", async () => {
  const pot = potById(initialState(), "tatil");
  const denenen: string[] = [];
  const sirayla = (status: number) => (async (_: unknown, init: RequestInit) => {
    denenen.push(JSON.parse(init.body as string).model);
    return denenen.length === 1 ? new Response("{}", { status }) : yanit({ destination: "İzmir" })("");
  }) as typeof fetch;
  assert.deepEqual(await parseWish(pot, "x", sirayla(503)), { destination: "İzmir" });
  assert.equal(denenen.length, 2);
  denenen.length = 0;
  await assert.rejects(parseWish(pot, "x", sirayla(403)), /403/);
  assert.equal(denenen.length, 1);
});

test("modelin katalogla çelişen gerekçesi gösterilmez", async () => {
  const { gerekceTutarli } = await import("../src/server/gemini.ts");
  // t1: 2 yıl garanti ve en ucuz; t3: 1 yıl garanti
  assert.equal(gerekceTutarli("Daha pahalı ama 1 yıl garanti sunuyor.", "t3", ["t1", "t3"]), false);
  assert.equal(gerekceTutarli("Daha pahalı ve garantisi daha kısa, ama puanı yüksek.", "t3", ["t1", "t3"]), true);
  assert.equal(gerekceTutarli("En ucuzu bu; daha uzun garantiden vazgeçiyorsun.", "t1", ["t1", "t3"]), false);
  assert.equal(gerekceTutarli("Daha yüksek puanlı alternatiflerden vazgeçiyorsun.", "t1", ["t1"]), false);
  assert.equal(gerekceTutarli("Bütçene uyuyor, 2 yıl garantisi var.", "t1", ["t1"]), true);
});
