import { matchesTask } from "./rules.ts";
import type { Offer, Task } from "./types.ts";

export interface Suggestion {
  offerId: string;
  reason: string;
}

/**
 * Ajan yalnızca arar ve gerekçesiyle seçenek sunar. Ödeme aracı yoktur.
 * Claude ile çalışan ajan da bu arayüzü uygulayacak.
 */
export interface Agent {
  name: string;
  propose(task: Task, offers: Offer[]): Suggestion[];
}

export const demoAgent: Agent = {
  name: "Demo ajanı (kural tabanlı, yapay zekâ modeli değil)",
  propose(task, offers) {
    return offers
      .filter((o) => matchesTask(o, task) && o.price <= task.maxPrice)
      .sort((a, b) => Number(b.refundable) - Number(a.refundable) || a.price - b.price)
      .slice(0, 3)
      .map((o) => ({
        offerId: o.id,
        reason: o.refundable
          ? "Tarihine ve bütçene uyuyor, iade edilebiliyor."
          : "Tarihine ve bütçene uyuyor; iade edilemez, buna dikkat et.",
      }));
  },
};
