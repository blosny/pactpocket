import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
import { demoAgent, type Agent } from "../domain/agent.ts";
import { CATALOG, findOffer } from "../domain/catalog.ts";
import { tl } from "../domain/money.ts";
import { evaluate, matchesTask } from "../domain/rules.ts";
import { percentOf, roundUp } from "../domain/savings.ts";
import type { Kurus, Offer, Task, Verdict } from "../domain/types.ts";
import { fakePaycell, type PaymentProvider } from "./payment.ts";

const APPROVAL_MS = 15 * 60 * 1000;

export interface Pot {
  id: string;
  name: string;
  target: Kurus;
  roundStep: Kurus;
  percent: number;
  balance: Kurus;
}
export interface Proposal {
  id: string;
  offer: Offer; // güncel fiyatıyla
  priceSeen: Kurus;
  reason: string;
}
export interface Payment {
  id: string;
  proposalId: string;
  title: string;
  amount: Kurus;
  status: "ODENDI" | "TESLIM" | "IADE";
  ref: string;
}
export interface Entry {
  at: number;
  amount: Kurus;
  note: string;
}
export interface AuditRow {
  at: number;
  potName: string;
  actor: string;
  action: string;
  decision: string;
  reason: string;
}

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS pot (id TEXT PRIMARY KEY, name TEXT, target INTEGER, round_step INTEGER, percent INTEGER, created INTEGER);
  CREATE TABLE IF NOT EXISTS ledger (pot_id TEXT, amount INTEGER, note TEXT, at INTEGER);
  CREATE TABLE IF NOT EXISTS task (pot_id TEXT PRIMARY KEY, destination TEXT, date_from TEXT, date_to TEXT, max_price INTEGER);
  CREATE TABLE IF NOT EXISTS proposal (id TEXT PRIMARY KEY, pot_id TEXT, offer_id TEXT, price_seen INTEGER, reason TEXT);
  CREATE TABLE IF NOT EXISTS payment (id TEXT PRIMARY KEY, proposal_id TEXT UNIQUE, pot_id TEXT, title TEXT, amount INTEGER, status TEXT, ref TEXT);
  CREATE TABLE IF NOT EXISTS price_override (offer_id TEXT PRIMARY KEY, price INTEGER);
  CREATE TABLE IF NOT EXISTS audit (pot_id TEXT, at INTEGER, actor TEXT, action TEXT, decision TEXT, reason TEXT);
`;

export function createService(
  path: string,
  { provider = fakePaycell, agent = demoAgent, now = Date.now }:
    { provider?: PaymentProvider; agent?: Agent; now?: () => number } = {},
) {
  const db = new DatabaseSync(path);
  db.exec("PRAGMA busy_timeout = 5000");
  db.exec(SCHEMA);

  const all = <T>(sql: string, ...p: (string | number)[]) => db.prepare(sql).all(...p) as T[];
  const get = <T>(sql: string, ...p: (string | number)[]) => db.prepare(sql).get(...p) as T | undefined;
  const run = (sql: string, ...p: (string | number)[]) => db.prepare(sql).run(...p);

  const log = (potId: string, actor: string, action: string, decision: string, reason: string) =>
    run("INSERT INTO audit VALUES (?,?,?,?,?,?)", potId, now(), actor, action, decision, reason);

  const balance = (potId: string): Kurus =>
    get<{ s: number }>("SELECT COALESCE(SUM(amount),0) AS s FROM ledger WHERE pot_id=?", potId)!.s;

  const addEntry = (potId: string, amount: Kurus, note: string) =>
    run("INSERT INTO ledger VALUES (?,?,?,?)", potId, amount, note, now());

  const currentOffer = (offerId: string): Offer => {
    const offer = findOffer(offerId);
    if (!offer) throw new Error("Katalogda olmayan bir seçenek.");
    const override = get<{ price: number }>("SELECT price FROM price_override WHERE offer_id=?", offerId);
    return override ? { ...offer, price: override.price } : offer;
  };

  function getPot(id: string): Pot | undefined {
    const row = get<Omit<Pot, "balance">>(
      "SELECT id, name, target, round_step AS roundStep, percent FROM pot WHERE id=?", id);
    return row && { ...row, balance: balance(id) };
  }

  function mustPot(id: string): Pot {
    const pot = getPot(id);
    if (!pot) throw new Error("Pot bulunamadı.");
    return pot;
  }

  const getTask = (potId: string): Task | undefined =>
    get<Task>(
      "SELECT destination, date_from AS dateFrom, date_to AS dateTo, max_price AS maxPrice FROM task WHERE pot_id=?",
      potId);

  function createPot(name: string, target: Kurus, roundStep: Kurus, percent: number): string {
    if (!name.trim()) throw new Error("Pota bir ad ver.");
    if (target <= 0) throw new Error("Hedef tutar sıfırdan büyük olmalı.");
    if (!Number.isInteger(percent) || percent < 0 || percent > 50)
      throw new Error("Yüzde 0 ile 50 arasında olmalı.");
    const id = randomUUID().slice(0, 8);
    run("INSERT INTO pot VALUES (?,?,?,?,?,?)", id, name.trim().slice(0, 60), target, roundStep, percent, now());
    log(id, "Kullanıcı", "Pot açıldı", "", `Hedef ${tl(target)}`);
    return id;
  }

  function deposit(potId: string, amount: Kurus) {
    mustPot(potId);
    if (amount <= 0) throw new Error("Tutar sıfırdan büyük olmalı.");
    addEntry(potId, amount, "Elle ekleme");
  }

  /** Örnek bir harcama: küsurat ve yüzde kuralı pota para aktarır. */
  function spend(potId: string, spent: Kurus) {
    const pot = mustPot(potId);
    if (spent <= 0) throw new Error("Harcama sıfırdan büyük olmalı.");
    const up = roundUp(spent, pot.roundStep);
    const pct = percentOf(spent, pot.percent);
    if (up > 0) addEntry(potId, up, `Küsurat (${tl(spent)} harcama)`);
    if (pct > 0) addEntry(potId, pct, `%${pot.percent} birikim (${tl(spent)} harcama)`);
  }

  function assignTask(potId: string, task: Task) {
    mustPot(potId);
    if (!task.destination || !task.dateFrom || !task.dateTo) throw new Error("Görevin tüm alanlarını doldur.");
    if (task.dateFrom > task.dateTo) throw new Error("Başlangıç tarihi bitişten sonra olamaz.");
    if (task.maxPrice <= 0) throw new Error("Bütçe sıfırdan büyük olmalı.");
    run("INSERT OR REPLACE INTO task VALUES (?,?,?,?,?)",
      potId, task.destination, task.dateFrom, task.dateTo, task.maxPrice);
    run("DELETE FROM proposal WHERE pot_id=? AND id NOT IN (SELECT proposal_id FROM payment)", potId);
    log(potId, "Kullanıcı", "Görev verildi", "",
      `${task.destination}, ${task.dateFrom} – ${task.dateTo}, en fazla ${tl(task.maxPrice)}`);

    const offers = CATALOG.map((o) => currentOffer(o.id));
    let count = 0;
    for (const s of agent.propose(task, offers).slice(0, 3)) {
      const offer = offers.find((o) => o.id === s.offerId);
      // Ajanın cevabı denetlenir: uydurma veya göreve uymayan seçenek gösterilmez.
      if (!offer || !matchesTask(offer, task) || offer.price > task.maxPrice) {
        log(potId, "Ajan", "Seçenek elendi", "RED", `Geçersiz öneri: ${s.offerId}`);
        continue;
      }
      run("INSERT INTO proposal VALUES (?,?,?,?,?)", randomUUID().slice(0, 8), potId, offer.id, offer.price, s.reason);
      count++;
    }
    log(potId, "Ajan", "Seçenek sunuldu", "", `${count} seçenek`);
  }

  function getProposals(potId: string): Proposal[] {
    return all<{ id: string; offerId: string; priceSeen: number; reason: string }>(
      "SELECT id, offer_id AS offerId, price_seen AS priceSeen, reason FROM proposal WHERE pot_id=? ORDER BY rowid",
      potId,
    ).map((r) => ({ id: r.id, priceSeen: r.priceSeen, reason: r.reason, offer: currentOffer(r.offerId) }));
  }

  /**
   * "Onayla ve öde". Onay, kullanıcının gördüğü fiyata bağlıdır.
   * Aynı öneri için ikinci istek yeniden para çekmez.
   */
  function approveAndPay(proposalId: string, seenPrice: Kurus): Verdict {
    db.exec("BEGIN IMMEDIATE");
    try {
      const verdict = payLocked(proposalId, seenPrice);
      db.exec("COMMIT");
      return verdict;
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }

  function payLocked(proposalId: string, seenPrice: Kurus): Verdict {
    const p = get<{ potId: string; offerId: string }>(
      "SELECT pot_id AS potId, offer_id AS offerId FROM proposal WHERE id=?", proposalId);
    if (!p) throw new Error("Öneri bulunamadı.");

    if (get("SELECT 1 FROM payment WHERE proposal_id=?", proposalId)) {
      const verdict: Verdict = { decision: "RED", reason: "Bu ödeme zaten yapıldı; ikinci kez çekilmedi." };
      log(p.potId, "Kural motoru", "Tekrar eden ödeme", verdict.decision, verdict.reason);
      return verdict;
    }

    const task = getTask(p.potId);
    if (!task) throw new Error("Bu potta görev yok.");
    const offer = currentOffer(p.offerId);
    const time = now();
    const verdict = evaluate({
      task,
      offer,
      approval: { offerId: offer.id, maxPrice: seenPrice, expiresAt: time + APPROVAL_MS },
      balance: balance(p.potId),
      now: time,
    });
    log(p.potId, "Kullanıcı", "Onaylandı", "", `${offer.title}, ${tl(seenPrice)}`);
    log(p.potId, "Kural motoru", "Ödeme kararı", verdict.decision, verdict.reason);

    if (verdict.decision === "YENIDEN_SOR")
      run("UPDATE proposal SET price_seen=? WHERE id=?", offer.price, proposalId);
    if (verdict.decision !== "IZIN") return verdict;

    const { ref } = provider.pay(proposalId, offer.price);
    run("INSERT INTO payment VALUES (?,?,?,?,?,?,?)",
      randomUUID().slice(0, 8), proposalId, p.potId, offer.title, offer.price, "ODENDI", ref);
    addEntry(p.potId, -offer.price, offer.title);
    log(p.potId, "Ödeme", "Ödendi", "IZIN", `${tl(offer.price)} (${ref})`);
    return verdict;
  }

  const getPayments = (potId: string) =>
    all<Payment>(
      "SELECT id, proposal_id AS proposalId, title, amount, status, ref FROM payment WHERE pot_id=? ORDER BY rowid",
      potId);

  function closePayment(paymentId: string, status: "TESLIM" | "IADE") {
    const row = get<{ potId: string; amount: number; status: string; ref: string; title: string }>(
      "SELECT pot_id AS potId, amount, status, ref, title FROM payment WHERE id=?", paymentId);
    if (!row) throw new Error("Ödeme bulunamadı.");
    if (row.status !== "ODENDI") throw new Error("Bu ödeme zaten sonuçlanmış.");
    run("UPDATE payment SET status=? WHERE id=?", status, paymentId);
    if (status === "IADE") {
      provider.refund(row.ref);
      addEntry(row.potId, row.amount, `İade: ${row.title}`);
      log(row.potId, "Ödeme", "İade edildi", "", `${tl(row.amount)} pota döndü`);
    } else {
      log(row.potId, "Kullanıcı", "Teslim onaylandı", "", row.title);
    }
  }

  /** Demo paneli: sağlayıcının fiyatı değiştirmesini taklit eder. */
  function raisePrice(offerId: string, amount: Kurus) {
    const offer = currentOffer(offerId);
    run("INSERT OR REPLACE INTO price_override VALUES (?,?)", offerId, offer.price + amount);
  }

  function reset() {
    for (const t of ["pot", "ledger", "task", "proposal", "payment", "price_override", "audit"])
      db.exec(`DELETE FROM ${t}`);
    const id = createPot("Kapadokya tatili", 600000, 1000, 5);
    deposit(id, 520000);
    return id;
  }

  return {
    createPot, deposit, spend, assignTask, approveAndPay, closePayment, raisePrice, reset,
    getPot, getTask, getProposals, getPayments,
    listPots: () => all<{ id: string }>("SELECT id FROM pot ORDER BY created").map((r) => getPot(r.id)!),
    entries: (potId: string) =>
      all<Entry>("SELECT at, amount, note FROM ledger WHERE pot_id=? ORDER BY rowid DESC", potId),
    auditLog: () =>
      all<AuditRow>(
        `SELECT a.at, p.name AS potName, a.actor, a.action, a.decision, a.reason
         FROM audit a JOIN pot p ON p.id = a.pot_id ORDER BY a.rowid DESC LIMIT 100`),
    close: () => db.close(),
  };
}

export type Service = ReturnType<typeof createService>;
