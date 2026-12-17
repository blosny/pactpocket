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
