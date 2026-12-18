import { monthName } from "../../domain/engine.ts";
import { currentState } from "../../server/visitor.ts";

export const dynamic = "force-dynamic";

const karar = { IZIN: "İzin", RED: "Red", YENIDEN_SOR: "Yeniden sor" } as const;

export default async function Hareketler() {
  const { logs } = await currentState();
  return (
    <>
      <section className="baslik">
        <h1>Hareketler</h1>
        <p>Her istek, verilen karar ve nedeni burada görünür.</p>
      </section>
      <div className="panel kaydir">
        <table>
          <thead><tr><th>Ay</th><th>Pot</th><th>Kim</th><th>Karar</th><th>Ne oldu</th></tr></thead>
          <tbody>
            {logs.map((l, i) => (
              <tr key={i}>
                <td>{monthName(l.month)}</td><td>{l.pot}</td><td>{l.actor}</td>
                <td>{l.decision && <span className={`rozet ${l.decision}`}>{karar[l.decision]}</span>}</td>
                <td>{l.text}{l.lines ? ` — ${l.lines.join("; ")}` : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
