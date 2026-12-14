import { mkdirSync } from "node:fs";
import { createService, type Service } from "./service.ts";

const store = globalThis as unknown as { pactpocket?: Service };

export function service(): Service {
  if (!store.pactpocket) {
    mkdirSync("data", { recursive: true });
    const s = createService("data/demo.db");
    if (s.listPots().length === 0) s.reset();
    store.pactpocket = s;
  }
  return store.pactpocket;
}
