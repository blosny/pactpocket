// Para her yerde kuruş olarak tam sayıdır.
export type Kurus = number;

export interface Offer {
  id: string;
  category: "ucus";
  title: string;
  provider: string;
  destination: string;
  date: string; // YYYY-MM-DD
  price: Kurus;
  refundable: boolean;
}

export interface Task {
  destination: string;
  dateFrom: string;
  dateTo: string;
  maxPrice: Kurus;
}

export interface Approval {
  offerId: string;
  maxPrice: Kurus;
  expiresAt: number; // epoch ms
}

export type Decision = "IZIN" | "RED" | "YENIDEN_SOR";

export interface Verdict {
  decision: Decision;
  reason: string;
}
