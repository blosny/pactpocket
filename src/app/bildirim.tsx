"use client";

import { useEffect, useState } from "react";

/** Son işlemin sonucu. Kendi satırında durur, hiçbir yazının üstüne binmez. Uyarılar kapatılana dek kalır. */
export function Bildirim({ ton, metin }: { ton: "tamam" | "sor" | "red"; metin: string }) {
  const [acik, setAcik] = useState(true);
  useEffect(() => {
    if (ton !== "tamam") return;
    const t = setTimeout(() => setAcik(false), 8000);
    return () => clearTimeout(t);
  }, [ton]);
  if (!acik) return null;
  return (
    <div role="status" className={`bildirim ${ton}`}>
      <span>{metin}</span>
      <button type="button" aria-label="Bildirimi kapat" onClick={() => setAcik(false)}>×</button>
    </div>
  );
}
