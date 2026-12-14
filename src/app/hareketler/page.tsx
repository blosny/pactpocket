import { service } from "../../server/instance.ts";

export const dynamic = "force-dynamic";

const karar: Record<string, string> = { IZIN: "İzin", RED: "Red", YENIDEN_SOR: "Yeniden sor" };

export default function Hareketler() {
  const rows = service().auditLog();
  return (
    <>
      <h1>Hareketler</h1>
      <p>Her istek, verilen karar ve nedeni burada görünür.</p>
      <div className="kart kaydir">
        <table>
          <thead>
            <tr><th>Saat</th><th>Pot</th><th>Kim</th><th>Ne oldu</th><th>Karar</th><th>Neden / ayrıntı</th></tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                <td>{new Date(r.at).toLocaleTimeString("tr-TR")}</td>
                <td>{r.potName}</td>
                <td>{r.actor}</td>
                <td>{r.action}</td>
                <td>{r.decision && <span className={`rozet ${r.decision}`}>{karar[r.decision]}</span>}</td>
                <td>{r.reason}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
