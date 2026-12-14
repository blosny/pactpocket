import { tl } from "./money.ts";
import type { Approval, Kurus, Offer, Task, Verdict } from "./types.ts";

export function matchesTask(offer: Offer, task: Task): boolean {
  return (
    offer.destination === task.destination &&
    offer.date >= task.dateFrom &&
    offer.date <= task.dateTo
  );
}

interface Input {
  task: Task;
  offer: Offer; // price alanı güncel fiyattır
  approval: Approval | null;
  balance: Kurus;
  now: number;
}

/** Ödeme kararı burada verilir. Yapay zekâ bu kararı veremez ve değiştiremez. */
export function evaluate({ task, offer, approval, balance, now }: Input): Verdict {
  const red = (reason: string): Verdict => ({ decision: "RED", reason });
  const sor = (reason: string): Verdict => ({ decision: "YENIDEN_SOR", reason });

  if (!approval) return sor("Bu seçenek için onayın yok.");
  if (approval.offerId !== offer.id) return red("Onay başka bir seçenek için verilmiş.");
  if (!matchesTask(offer, task)) return red("Seçenek, verdiğin görevin yer veya tarihine uymuyor.");
  if (offer.price > task.maxPrice)
    return red(`Fiyat ${tl(offer.price)}, görev bütçen ${tl(task.maxPrice)}.`);
  if (now > approval.expiresAt) return sor("Onayın süresi doldu.");
  if (offer.price > approval.maxPrice)
    return sor(`Fiyat ${tl(approval.maxPrice)} iken ${tl(offer.price)} oldu.`);
  if (offer.price > balance)
    return red(`Potta ${tl(balance)} var, ${tl(offer.price - balance)} eksik.`);
  return { decision: "IZIN", reason: "Görev, bütçe, onay ve pot bakiyesi uygun." };
}
