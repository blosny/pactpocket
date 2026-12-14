import { tl } from "../domain/money.ts";
import type { Pot } from "../server/service.ts";

export type Arama = Promise<{ tur?: string; mesaj?: string }>;

export function Mesaj({ tur, mesaj }: { tur?: string; mesaj?: string }) {
  if (!mesaj) return null;
  const sinif = tur === "red" || tur === "sor" ? tur : "tamam";
  return <p role="status" className={`mesaj ${sinif}`}>{mesaj}</p>;
}

export function Ilerleme({ pot }: { pot: Pot }) {
  const oran = Math.min(100, Math.round((pot.balance / pot.target) * 100));
  return (
    <>
      <p className="bakiye">
        {tl(pot.balance)} <small>/ {tl(pot.target)} hedef</small>
      </p>
      <progress value={oran} max={100}>{oran}%</progress>
    </>
  );
}
