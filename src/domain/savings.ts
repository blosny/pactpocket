type Kurus = number; // para her yerde kuruş olarak tam sayı

/** Harcamayı bir üst basamağa yuvarlar; aradaki fark pota gider. */
export function roundUp(spent: Kurus, step: Kurus): Kurus {
  if (step <= 0) return 0;
  return (step - (spent % step)) % step;
}

/** Harcamanın yüzdesi; kuruşun altı atılır. */
export function percentOf(spent: Kurus, percent: number): Kurus {
  if (percent <= 0) return 0;
  return Math.floor((spent * percent) / 100);
}

/** Harcama tutarına göre birikim oranı: "0–100 TL arası %10" gibi. upTo null ise üst sınır yoktur. */
export interface Tier { upTo: Kurus | null; percent: number }

export const VARSAYILAN_ORANLAR: Tier[] = [
  { upTo: 10_000, percent: 10 },
  { upTo: 50_000, percent: 5 },
  { upTo: null, percent: 2 },
];

/** Harcamanın düştüğü aralığın oranıyla pota giden tutar. */
export function tierSaving(spent: Kurus, tiers: Tier[]): Kurus {
  const tier = tiers.find((t) => t.upTo === null || spent <= t.upTo) ?? tiers.at(-1);
  return tier ? percentOf(spent, tier.percent) : 0;
}
