"use client";

import { useState } from "react";
import { ArrowRight, ChartNoAxesCombined, RotateCcw } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const amount = z
  .string()
  .regex(
    /^([0-9]{1,12}|[0-9]{1,3}(\.[0-9]{3}){1,3})$/,
    "Escribe un valor en pesos enteros, hasta 12 cifras.",
  );
const schema = z.object({ income: amount, expenses: amount, purchase: amount });
const fields = [
  ["income", "Ingresos mensuales"],
  ["expenses", "Gastos mensuales"],
  ["purchase", "Compra única"],
] as const;
const pesos = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
});
const parse = (value: string) => Number(value.replaceAll(".", ""));

export default function Lab() {
  const [result, setResult] = useState<{ net: number; cost: number }>();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
  });

  return (
    <>
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-5 py-5">
          <ChartNoAxesCombined
            className="rounded-xl bg-emerald-600 p-2 text-white"
            size={40}
          />
          <a href="/" className="font-bold tracking-widest">
            ← FINANZIA
          </a>
          <span className="ml-auto text-sm text-slate-600">COP · Colombia</span>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-5 py-10 md:py-16">
        <p className="font-semibold text-emerald-700">Laboratorio financiero</p>
        <h1 className="my-3 text-3xl font-semibold tracking-tight md:text-4xl">
          ¿Cómo afectaría una compra a tu ahorro?
        </h1>
        <p className="mb-8 text-slate-600">
          Simula con tus propias cifras. Los datos quedan en esta pantalla y se
          borran al recargar.
        </p>
        <div className="grid gap-5 md:grid-cols-2">
          <form
            className="space-y-5 rounded-3xl border border-slate-200 bg-white p-7"
            onChange={() => setResult(undefined)}
            onSubmit={handleSubmit(({ income, expenses, purchase }) =>
              setResult({
                net: parse(income) - parse(expenses),
                cost: parse(purchase),
              }),
            )}
          >
            {fields.map(([id, label]) => (
              <label key={id} className="block text-sm font-medium">
                {label}
                <span className="mt-2 flex gap-3 rounded-xl border border-slate-300 px-4 py-3 text-base">
                  ${" "}
                  <input
                    inputMode="numeric"
                    placeholder="0"
                    autoComplete="off"
                    aria-invalid={!!errors[id]}
                    {...register(id)}
                  />
                </span>
                {errors[id] && (
                  <small role="alert" className="text-red-700">
                    {errors[id].message}
                  </small>
                )}
              </label>
            ))}
            <div className="flex gap-3">
              <button className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-700 p-3 font-semibold text-white hover:bg-emerald-800">
                Simular compra <ArrowRight size={18} />
              </button>
              <button
                type="button"
                aria-label="Limpiar valores"
                title="Limpiar valores"
                className="rounded-xl border border-slate-200 px-4"
                onClick={() => {
                  reset();
                  setResult(undefined);
                }}
              >
                <RotateCcw size={18} />
              </button>
            </div>
          </form>
          <section
            aria-live="polite"
            className="rounded-3xl bg-[#102f39] p-7 text-white"
          >
            <h2 className="text-xl font-semibold">
              Ahorro acumulado tras la compra
            </h2>
            <p className="mt-3 text-sm text-slate-300">
              {result
                ? "Ahorro mensual antes de comprar"
                : "Ingresa los tres valores y pulsa Simular compra. Puedes usar cero para omitir la compra."}
            </p>
            {result && (
              <p className="mt-1 text-2xl text-emerald-300">
                {pesos.format(result.net)}
              </p>
            )}
            <dl className="my-6">
              {[3, 6, 12].map((months) => (
                <div
                  key={months}
                  className="flex flex-wrap justify-between gap-2 border-t border-white/15 py-4"
                >
                  <dt>En {months} meses</dt>
                  <dd className="font-semibold tabular-nums">
                    {result
                      ? pesos.format(months * result.net - result.cost)
                      : "—"}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="text-sm text-slate-300">
              Se parte de cero, con ingresos y gastos constantes. La compra se
              descuenta una vez, sin intereses. Un valor negativo indica un
              faltante.
            </p>
          </section>
        </div>
      </main>
    </>
  );
}
