"use client";

import { useFormStatus } from "react-dom";
import { useEffect, useState, type ReactNode } from "react";

/** Geri alınamayan işlemler: ilk basış sorar, ikinci basış yapar. Beş saniyede vazgeçilmiş sayılır. */
export function IkiAdim({ children, soru, className = "metin" }: { children: ReactNode; soru: string; className?: string }) {
  const { pending } = useFormStatus();
  const [soruldu, setSoruldu] = useState(false);
  useEffect(() => {
    if (!soruldu) return;
    const t = setTimeout(() => setSoruldu(false), 5000);
    return () => clearTimeout(t);
  }, [soruldu]);
  return (
    <button className={soruldu ? "tehlike" : className} disabled={pending} aria-live="polite"
      onClick={(e) => { if (!soruldu) { e.preventDefault(); setSoruldu(true); } }}>
      {pending ? "Çalışıyor…" : soruldu ? soru : children}
    </button>
  );
}

export function Gonder({ children, bekleme = "Çalışıyor…", className, ad }: { children: ReactNode; bekleme?: string; className?: string; ad?: string }) {
  const { pending } = useFormStatus();
  return (
    <button className={className} disabled={pending} aria-label={ad}>
      {pending ? bekleme : children}
    </button>
  );
}
