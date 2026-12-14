import type { Kurus } from "../domain/types.ts";

/** Gerçek Paycell entegrasyonu ileride bu arayüzü uygulayacak. */
export interface PaymentProvider {
  pay(idempotencyKey: string, amount: Kurus): { ref: string };
  refund(ref: string): void;
}

export const fakePaycell: PaymentProvider = {
  pay: (idempotencyKey) => ({ ref: `SAHTE-${idempotencyKey}` }),
  refund: () => {},
};
