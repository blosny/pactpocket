import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { load, validId } from "./store.ts";

const NAME = "pp_demo";

export async function currentState() {
  return load((await cookies()).get(NAME)?.value);
}

/** Yalnızca sunucu eylemlerinde: çerez yoksa oluşturur. */
export async function visitorId() {
  const jar = await cookies();
  const id = jar.get(NAME)?.value;
  if (validId(id)) return id;
  const fresh = randomUUID();
  jar.set(NAME, fresh, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
  return fresh;
}
