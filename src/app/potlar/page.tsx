import Link from "next/link";
import { service } from "../../server/instance.ts";
import { demoSifirla, potAc } from "../actions.ts";
import { Ilerleme, Mesaj, type Arama } from "../parts.tsx";

export const dynamic = "force-dynamic";

export default async function Potlar({ searchParams }: { searchParams: Arama }) {
  const { tur, mesaj } = await searchParams;
  const potlar = service().listPots();
  return (
    <>
      <h1>Potlarım</h1>
      <Mesaj tur={tur} mesaj={mesaj} />
      <div className="izgara iki">
        <section>
          {potlar.map((pot) => (
            <article key={pot.id} className="kart">
              <h2><Link href={`/potlar/${pot.id}`}>{pot.name}</Link></h2>
              <Ilerleme pot={pot} />
            </article>
          ))}
          <form action={demoSifirla}>
            <button className="ikincil">Demoyu sıfırla</button>
          </form>
        </section>
        <form action={potAc} className="kart">
          <h2>Yeni pot</h2>
          <label>Hedefin adı <input name="name" required maxLength={60} placeholder="Yaz tatili" /></label>
          <label>Hedef tutar (TL) <input name="target" required inputMode="decimal" placeholder="6000" /></label>
          <label>
            Küsurat yuvarlama
            <select name="roundStep" defaultValue="10">
              <option value="0">Kapalı</option>
              <option value="10">10 TL üstüne</option>
              <option value="50">50 TL üstüne</option>
            </select>
          </label>
          <label>Harcamadan yüzde <input name="percent" type="number" min={0} max={50} defaultValue={5} /></label>
          <button>Pot aç</button>
        </form>
      </div>
    </>
  );
}
