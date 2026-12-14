import assert from "node:assert/strict";
import { test } from "node:test";
import type { Agent } from "../src/domain/agent.ts";
import { createService } from "../src/server/service.ts";

const gorev = { destination: "Kapadokya", dateFrom: "2027-06-21", dateTo: "2027-06-24", maxPrice: 500000 };

function hazirla(agent?: Agent) {
  const s = createService(":memory:", agent ? { agent } : {});
  const pot = s.reset();
  s.assignTask(pot, gorev);
  return { s, pot };
}

test("öner, onayla, öde, iade et: para pota döner", () => {
  const { s, pot } = hazirla();
  const [ilk] = s.getProposals(pot);
  assert.equal(s.approveAndPay(ilk.id, ilk.priceSeen).decision, "IZIN");
  assert.equal(s.getPot(pot)!.balance, 520000 - ilk.priceSeen);
  s.closePayment(s.getPayments(pot)[0].id, "IADE");
  assert.equal(s.getPot(pot)!.balance, 520000);
});

test("aynı ödeme ikinci kez çekilmez", () => {
  const { s, pot } = hazirla();
  const [ilk] = s.getProposals(pot);
  s.approveAndPay(ilk.id, ilk.priceSeen);
  assert.equal(s.approveAndPay(ilk.id, ilk.priceSeen).decision, "RED");
  assert.equal(s.getPayments(pot).length, 1);
  assert.equal(s.getPot(pot)!.balance, 520000 - ilk.priceSeen);
});

test("fiyat artınca para çekilmez, yeni fiyatla onay istenir", () => {
  const { s, pot } = hazirla();
  const [ilk] = s.getProposals(pot);
  s.raisePrice(ilk.offer.id, 30000);
  assert.equal(s.approveAndPay(ilk.id, ilk.priceSeen).decision, "YENIDEN_SOR");
  assert.equal(s.getPot(pot)!.balance, 520000);
  const [yeni] = s.getProposals(pot);
  assert.equal(yeni.priceSeen, ilk.priceSeen + 30000);
  assert.equal(s.approveAndPay(yeni.id, yeni.priceSeen).decision, "IZIN");
});

test("ajanın uydurma veya bütçe dışı önerisi gösterilmez", () => {
  const kotu: Agent = {
    name: "kötü",
    propose: () => [
      { offerId: "yok-1", reason: "uydurma" },
      { offerId: "kap-4", reason: "bütçe dışı" },
      { offerId: "kap-1", reason: "geçerli" },
    ],
  };
  const { s, pot } = hazirla(kotu);
  assert.deepEqual(s.getProposals(pot).map((p) => p.offer.id), ["kap-1"]);
});
