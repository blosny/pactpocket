import type { ReactNode } from "react";
import Link from "next/link";
import "./globals.css";

export const metadata = {
  title: "PactPocket",
  description: "Hedefin için biriktir. Ajan arasın, ödemeyi sen onayla.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="tr">
      <body>
        <main>{children}</main>
        <footer>
          Prototip · harcamalar, ödeme, firmalar ve fiyatlar temsilidir · <Link href="/gizlilik">Gizlilik ve KVKK notu</Link>
        </footer>
      </body>
    </html>
  );
}
