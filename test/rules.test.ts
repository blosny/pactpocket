import assert from "node:assert/strict";
import { test } from "node:test";
import { toKurus } from "../src/domain/money.ts";
import { evaluate } from "../src/domain/rules.ts";
import { percentOf, roundUp } from "../src/domain/savings.ts";
import type { Offer, Task } from "../src/domain/types.ts";

const task: Task = { destination: "Kapadokya", dateFrom: "2027-06-21", dateTo: "2027-06-24", maxPrice: 500000 };
const offer: Offer = {
  id: "a", category: "ucus", title: "Uçuş", provider: "X",
  destination: "Kapadokya", date: "2027-06-22", price: 400000, refundable: true,
};
const base = {
  task, offer, balance: 500000, now: 1000,
  approval: { offerId: "a", maxPrice: 400000, expiresAt: 2000 },
};

test("uygun ödeme geçer", () => assert.equal(evaluate(base).decision, "IZIN"));

test("onay yoksa yeniden sorulur", () =>
  assert.equal(evaluate({ ...base, approval: null }).decision, "YENIDEN_SOR"));

test("başka seçeneğin onayı kullanılamaz", () =>
  assert.equal(evaluate({ ...base, approval: { ...base.approval, offerId: "b" } }).decision, "RED"));

test("görev dışı yer reddedilir", () =>
  assert.equal(evaluate({ ...base, offer: { ...offer, destination: "İzmir" } }).decision, "RED"));

test("bütçe üstü reddedilir", () =>
  assert.equal(evaluate({ ...base, offer: { ...offer, price: 500001 } }).decision, "RED"));

test("süresi dolan onay yeniden sorulur", () =>
  assert.equal(evaluate({ ...base, now: 2001 }).decision, "YENIDEN_SOR"));

test("fiyat artarsa yeniden sorulur", () =>
  assert.equal(evaluate({ ...base, offer: { ...offer, price: 400001 } }).decision, "YENIDEN_SOR"));

test("pot yetmezse reddedilir", () =>
  assert.equal(evaluate({ ...base, balance: 399999 }).decision, "RED"));

test("küsurat ve yüzde kuruş olarak hesaplanır", () => {
  assert.equal(roundUp(8750, 1000), 250);
  assert.equal(roundUp(9000, 1000), 0);
  assert.equal(percentOf(8750, 5), 437);
});

test("tutar kuruşa çevrilir, bozuk girdi reddedilir", () => {
  assert.equal(toKurus("12,50"), 1250);
  assert.throws(() => toKurus("-5"));
  assert.throws(() => toKurus("abc"));
});
