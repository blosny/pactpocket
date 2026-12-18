import type { ReactNode } from "react";
import Link from "next/link";
import "./globals.css";
import { sifirla } from "./actions.ts";
import { Gonder } from "./parts.tsx";

export const metadata = {
  title: "PactPocket",
  description: "Sen harcarken biriksin, ajanın fiyatı kollasın, ödemeyi sen onayla.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="tr">
      <body>
        <header className="ust-serit">
          <Link href="/" className="marka">PactPocket</Link>
          <nav>
            <Link href="/">Demo</Link>
            <Link href="/hareketler">Hareketler</Link>
            <form action={sifirla}><Gonder className="metin" bekleme="Sıfırlanıyor…">Baştan başla</Gonder></form>
          </nav>
        </header>
        <main>{children}</main>
        <footer>Prototip: harcamalar, ödeme, firmalar ve fiyatlar temsilidir. Gerçek para hareketi yoktur. · <Link href="/gizlilik">Gizlilik ve KVKK notu</Link></footer>
      </body>
    </html>
  );
}
