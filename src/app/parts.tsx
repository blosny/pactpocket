"use client";

import { useFormStatus } from "react-dom";
import type { ReactNode } from "react";

export function Gonder({ children, bekleme = "Çalışıyor…", className }: { children: ReactNode; bekleme?: string; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button className={className} disabled={pending}>
      {pending ? bekleme : children}
    </button>
  );
}
