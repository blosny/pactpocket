import { cookies } from "next/headers";
import { blankState, type State } from "../domain/engine.ts";
import { coz, EN_COK_PARCA, kodla } from "./durum.ts";

const NAME = "pp_demo";
const SECENEK = { httpOnly: true, sameSite: "lax", secure: Boolean(process.env.VERCEL), path: "/", maxAge: 60 * 60 * 24 * 30 } as const;

export async function currentState(): Promise<State> {
  const jar = await cookies();
  const parcalar: string[] = [];
  for (let i = 0; i < EN_COK_PARCA; i++) {
    const deger = jar.get(NAME + i)?.value;
    if (!deger) break;
    parcalar.push(deger);
  }
  return coz(parcalar) ?? blankState();
}

/** Yalnızca sunucu eylemlerinde çağrılabilir. */
export async function saveState(state: State) {
  const jar = await cookies();
  const parcalar = kodla(state);
  for (let i = 0; i < EN_COK_PARCA; i++) {
    if (parcalar[i]) jar.set(NAME + i, parcalar[i], SECENEK);
    else if (jar.has(NAME + i)) jar.delete(NAME + i);
  }
  if (jar.has(NAME)) jar.delete(NAME); // eski sürümün kimlik çerezi
}
