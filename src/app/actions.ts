"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { toKurus } from "../domain/money.ts";
import type { Verdict } from "../domain/types.ts";
import { service } from "../server/instance.ts";

const text = (form: FormData, key: string) => String(form.get(key) ?? "");

/** İşlemi yapar, sonucu sayfaya mesaj olarak taşır. */
function sonuc(path: string, is: () => Verdict | string | void): never {
  let tur = "tamam";
  let mesaj = "";
  try {
    const r = is();
    if (typeof r === "string") mesaj = r;
    else if (r) {
      tur = r.decision === "IZIN" ? "tamam" : r.decision === "RED" ? "red" : "sor";
      mesaj = r.decision === "IZIN" ? `Ödeme yapıldı. ${r.reason}` : r.reason;
    }
  } catch (error) {
    tur = "red";
    mesaj = error instanceof Error ? error.message : "Bir şeyler ters gitti.";
  }
  revalidatePath("/", "layout");
  redirect(mesaj ? `${path}?${new URLSearchParams({ tur, mesaj })}` : path);
}

const potYolu = (form: FormData) => `/potlar/${encodeURIComponent(text(form, "potId"))}`;

export async function potAc(form: FormData) {
  let id = "";
  try {
    id = service().createPot(
      text(form, "name"),
      toKurus(text(form, "target")),
      Number(text(form, "roundStep")) * 100,
      Number(text(form, "percent")),
    );
  } catch (error) {
    const mesaj = error instanceof Error ? error.message : "Pot açılamadı.";
    redirect(`/potlar?${new URLSearchParams({ tur: "red", mesaj })}`);
  }
  revalidatePath("/", "layout");
  redirect(`/potlar/${id}`);
}

export async function paraEkle(form: FormData) {
  sonuc(potYolu(form), () => service().deposit(text(form, "potId"), toKurus(text(form, "amount"))));
}

export async function harcamaYap(form: FormData) {
  sonuc(potYolu(form), () => service().spend(text(form, "potId"), toKurus(text(form, "amount"))));
}

export async function gorevVer(form: FormData) {
  sonuc(potYolu(form), () =>
    service().assignTask(text(form, "potId"), {
      destination: text(form, "destination"),
      dateFrom: text(form, "dateFrom"),
      dateTo: text(form, "dateTo"),
      maxPrice: toKurus(text(form, "maxPrice")),
    }),
  );
}

export async function onaylaOde(form: FormData) {
  sonuc(potYolu(form), () =>
    service().approveAndPay(text(form, "proposalId"), Number(text(form, "seenPrice"))));
}

export async function teslimOnayla(form: FormData) {
  sonuc(potYolu(form), () => service().closePayment(text(form, "paymentId"), "TESLIM"));
}

export async function iadeIste(form: FormData) {
  sonuc(potYolu(form), () => service().closePayment(text(form, "paymentId"), "IADE"));
}

export async function fiyatArtir(form: FormData) {
  sonuc(potYolu(form), () => {
    service().raisePrice(text(form, "offerId"), 30000);
    return "Demo: sağlayıcı fiyatı 300 TL artırdı. Şimdi eski fiyatla onaylamayı dene.";
  });
}

export async function demoSifirla() {
  let id = "";
  id = service().reset();
  revalidatePath("/", "layout");
  redirect(`/potlar/${id}`);
}
