"use client";

import { useRef, useState } from "react";
import { turAdimi } from "./actions.ts";

// [altyazı, gösterilecek bölüm, ekranda kalma süresi]
const STEPS: [string, string, number][] = [
  ["Her hedefin ayrı bir potu ve o pota bağlı bir ajanı var.", "potlar", 4500],
  ["Bir ay geçti: harcamalardan küsurat ve yüzdeler potlara aktı. Ajanlar fiyatları yeniden taradı.", "akis", 5500],
  ["Bir ay daha: tatil potu yetti. Ajan seçimini gerekçesiyle sunuyor ve onay istiyor.", "pot-tatil", 8000],
  ["Sağlayıcı fiyatı tam bu sırada artırıyor. Ekranda hâlâ eski fiyat var.", "pot-tatil", 5000],
  ["Eski fiyatla onay: para çekilmedi, yeni fiyat için yeniden onay isteniyor.", "pot-tatil", 6000],
  ["Yeni fiyat onaylandı: ödeme yalnızca tatil potundan yapıldı.", "pot-tatil", 5500],
  ["Sorun çıktı, iade istendi: para aynı pota döndü, ajan aramaya devam ediyor.", "pot-tatil", 5500],
  ["Ajan başka potun parasına uzanırsa kural motoru durduruyor. Son söz her zaman sende.", "sinir", 6000],
];

export function Tur() {
  const [step, setStep] = useState<number | null>(null);
  const run = useRef(0);

  async function start() {
    const mine = ++run.current;
    for (let i = 0; i < STEPS.length; i++) {
      setStep(i);
      await turAdimi(i);
      if (run.current !== mine) return;
      document.getElementById(STEPS[i][1])?.scrollIntoView({ behavior: "smooth", block: "center" });
      await new Promise((r) => setTimeout(r, STEPS[i][2]));
      if (run.current !== mine) return;
    }
    setStep(null);
  }

  const stop = () => {
    run.current++;
    setStep(null);
  };

  return (
    <>
      <button type="button" className="beyaz buyuk" onClick={start} disabled={step !== null}>▶ Otomatik tur</button>
      {step !== null && (
        <div className="altyazi" role="status">
          <b>{step + 1}/{STEPS.length}</b>
          <span>{STEPS[step][0]}</span>
          <button type="button" className="ikincil" onClick={stop}>Durdur</button>
        </div>
      )}
    </>
  );
}
