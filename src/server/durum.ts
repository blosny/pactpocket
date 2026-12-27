import { brotliCompressSync, brotliDecompressSync } from "node:zlib";
import type { State } from "../domain/engine.ts";

// Demo durumu ziyaretçinin kendi çerezinde sıkıştırılmış taşınır. Sunucuda dosya tutulmaz; çünkü yayında
// birden çok sunucu kopyası çalışır ve birinin diskindeki dosyayı öbürü göremez.
const PARCA = 3500; // tarayıcı bir çerezde yaklaşık 4096 bayta izin verir
export const EN_COK_PARCA = 3; // toplam istek başlığı sunucu sınırının (16 KB) altında kalsın

/** Durumu çerez parçalarına çevirir. Sığmazsa en eski kayıtlar bırakılır; potlara ve paraya dokunulmaz. */
export function kodla(state: State): string[] {
  let logs = state.logs;
  for (;;) {
    const metin = brotliCompressSync(JSON.stringify({ ...state, logs })).toString("base64url");
    if (metin.length <= PARCA * EN_COK_PARCA) return metin.match(new RegExp(`.{1,${PARCA}}`, "g")) ?? [];
    if (!logs.length) throw new Error("Demo durumu çereze sığmadı.");
    logs = logs.slice(0, Math.floor(logs.length * 0.8));
  }
}

/** Eksik, bozuk veya eski biçimli çerezde null döner; site boş durumla açılır. */
export function coz(parcalar: string[]): State | null {
  if (!parcalar.length) return null;
  try {
    const s = JSON.parse(brotliDecompressSync(Buffer.from(parcalar.join(""), "base64url"), { maxOutputLength: 1_000_000 }).toString()) as State;
    const saglam = Number.isInteger(s.month) && s.month >= 0 && s.month <= 11 && [s.pots, s.spends, s.logs].every(Array.isArray) && typeof s.overrides === "object" && s.overrides !== null;
    return saglam ? s : null;
  } catch {
    return null;
  }
}
