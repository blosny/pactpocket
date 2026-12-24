type Kurus = number; // para her yerde kuruş olarak tam sayı

const bicim = new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" });

/** Kuruşu olmayan tutarda ",00" yazılmaz; rakamlar daha rahat okunur. */
export const tl = (kurus: Kurus): string => bicim.format(kurus / 100).replace(/,00$/, "");

/** Formdan gelen "1250", "12,50" veya "2.500,50 TL" değerini kuruşa çevirir. */
export function toKurus(input: string): Kurus {
  const text = input.trim().replace(/\s*(tl|₺|lira)$/i, "").replace(/^₺\s*/, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".");
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(text)) throw new Error("Geçerli bir tutar girin.");
  return Math.round(Number(text) * 100);
}
