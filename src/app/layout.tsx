import type { ReactNode } from "react";
import Link from "next/link";
import "./globals.css";

export const metadata = {
  title: "PactPocket",
  description: "Hedefin için biriktir, ajan hazırlasın, sen onayla.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="tr">
      <body>
        <header>
          <Link href="/" className="marka">PactPocket</Link>
          <nav>
            <Link href="/potlar">Potlarım</Link>
            <Link href="/hareketler">Hareketler</Link>
          </nav>
        </header>
        <main>{children}</main>
        <footer>Prototip: ödeme, firmalar ve fiyatlar temsilidir. Gerçek para hareketi yoktur.</footer>
      </body>
    </html>
  );
}
