import type { Offer } from "./types.ts";

// Temsili veri: firmalar ve fiyatlar gerçek değildir.
const ucus = (
  id: string,
  destination: string,
  date: string,
  saat: string,
  provider: string,
  tlFiyat: number,
  refundable: boolean,
): Offer => ({
  id,
  category: "ucus",
  title: `İstanbul → ${destination}, ${saat}`,
  provider,
  destination,
  date,
  price: tlFiyat * 100,
  refundable,
});

export const CATALOG: Offer[] = [
  ucus("kap-1", "Kapadokya", "2027-06-21", "07:40", "Bulut Havayolu", 3450, true),
  ucus("kap-2", "Kapadokya", "2027-06-21", "19:15", "Martı Air", 2980, false),
  ucus("kap-3", "Kapadokya", "2027-06-22", "10:05", "Peri Havayolu", 4200, true),
  ucus("kap-4", "Kapadokya", "2027-06-23", "13:30", "Martı Air", 6900, true),
  ucus("kap-5", "Kapadokya", "2027-07-02", "09:00", "Bulut Havayolu", 2500, true),
  ucus("izm-1", "İzmir", "2027-06-21", "08:20", "Martı Air", 2100, false),
  ucus("izm-2", "İzmir", "2027-06-22", "16:45", "Bulut Havayolu", 2650, true),
  ucus("ant-1", "Antalya", "2027-06-21", "06:55", "Peri Havayolu", 2800, true),
  ucus("ant-2", "Antalya", "2027-06-24", "21:10", "Martı Air", 2300, false),
];

export const DESTINATIONS = [...new Set(CATALOG.map((o) => o.destination))];

export const findOffer = (id: string): Offer | undefined => CATALOG.find((o) => o.id === id);
