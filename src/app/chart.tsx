import { BEKLE_ESIGI, monthName } from "../domain/engine.ts";
import { tl } from "../domain/money.ts";

/** Basamaklı fiyat grafiği: son altı ay ve bugün. */
export function FiyatGrafigi({ points }: { points: { month: number; price: number }[] }) {
  const prices = points.map((p) => p.price);
  const low = Math.min(...prices);
  const high = Math.max(...prices);
  const now = prices.at(-1)!;
  const x = (i: number) => 4 + (i * 292) / (points.length - 1);
  const y = (price: number) => 66 - ((price - low) / (high - low || 1)) * 56;
  const line = points.map((p, i) => (i === 0 ? `M${x(0)} ${y(p.price)}` : `H${x(i)} V${y(p.price)}`)).join(" ");
  // Uyarı da en düşük fiyata bakar; ikisi aynı ölçüyü kullanır ki birbirini yalanlamasın.
  const fark = Math.round((now / low - 1) * 100);
  const short = (month: number) => monthName(((month % 12) + 12) % 12).split(" ")[0].slice(0, 3);
  return (
    <figure className="grafik">
      <figcaption>
        <span>Fiyat geçmişi (temsili)</span>
        <b className={fark >= BEKLE_ESIGI ? "cikti" : "indi"}>{fark > 0 ? `En düşüğünden %${fark} yüksek` : "Son 6 ayın en düşüğü"}</b>
      </figcaption>
      <svg viewBox="0 0 300 80" role="img" aria-label={`En düşük ${tl(low)}, en yüksek ${tl(high)}, şu an ${tl(now)}`}>
        <path d={`${line} V72 H${x(0)} Z`} className="alan" />
        <path d={line} className="cizgi" />
        <circle cx={x(points.length - 1)} cy={y(now)} r="3.5" />
        <text x={x(0)} y="79">{short(points[0].month)}</text>
        <text x={x(points.length - 1)} y="79" textAnchor="end">{short(points.at(-1)!.month)}</text>
      </svg>
      <dl>
        <div><dt>En düşük</dt><dd>{tl(low)}</dd></div>
        <div><dt>En yüksek</dt><dd>{tl(high)}</dd></div>
        <div><dt>Şu an</dt><dd>{tl(now)}</dd></div>
      </dl>
    </figure>
  );
}
