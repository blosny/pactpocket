import type { ReactNode } from "react";
import Link from "next/link";
import "./globals.css";

export const metadata = {
  title: "PactPocket",
  description: "Sen harcarken biriksin, ajanın fiyatı kollasın, ödemeyi sen onayla.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="tr">
      <body>
        <header>
          <Link href="/" className="marka"><span>P</span> PactPocket</Link>
          <nav><Link href="/">Potlar</Link><Link href="/hareketler">Hareketler</Link></nav>
        </header>
        <main>{children}</main>
        <footer>Prototip: harcamalar, ödeme, firmalar ve fiyatlar temsilidir. Gerçek para hareketi yoktur.</footer>
      </body>
    </html>
  );
}
