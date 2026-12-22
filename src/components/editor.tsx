import { useState, useRef, useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { X } from "lucide-react";
import { db } from "../lib/db";
import { today, type Account, type Pair } from "../lib/ledger";

export type Mode = "account" | "entry" | "invite";
const kinds = {
  expense: "Gasto",
  income: "Ingreso",
  transfer: "Transferencia propia",
  settlement: "Pago entre nosotros",
};
type Fields = {
  kind: keyof typeof kinds;
  name: string;
  amount: string;
  day: string;
  from: string;
  to: string;
  category: string;
  person: string;
  shared: boolean;
};
const value = z
  .string()
  .trim()
  .regex(/^(?:\d{1,12}|\d{1,3}(?:\.\d{3}){1,3})$/)
  .transform((v) => Number(v.replaceAll(".", "")));
export function Editor({
  mode,
  pair,
  accounts,
  view,
  close,
  save,
}: {
  mode: Mode;
  pair: Pair;
  accounts: Account[];
  view: number;
  close: () => void;
  save: (day: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  const [message, notify] = useState(""),
    [token, setToken] = useState(""),
    [id] = useState(() => crypto.randomUUID());
  const {
    register,
    watch,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<Fields>({
    defaultValues: {
      day: today(),
      person: view === 2 ? "2" : "1",
      kind: "expense",
      shared: view === 3,
      from: (accounts.find((a) => view === a.person) ?? accounts[0])?.id,
    },
  });
  const kind = watch("kind"),
    from = accounts.find((a) => a.id === watch("from"));
  const move = kind === "transfer" || kind === "settlement";
  const options = accounts.filter(
    (a) =>
      a.id !== from?.id &&
      (kind === "transfer"
        ? a.person === from?.person
        : a.person !== from?.person),
  );
  const names = ["", pair.first_name, pair.second_name];
  const item = (a: Account) => (
    <option key={a.id} value={a.id}>
      {a.name} · {names[a.person]}
    </option>
  );
  const account = mode === "account";
  return (
    <dialog ref={dialog} onCancel={close}>
      <div className="flex items-center justify-between gap-3">
        <h2>
          {account
            ? "Agregar cuenta"
            : mode === "invite"
              ? "Invitar a mi pareja"
              : "Nuevo movimiento"}
        </h2>
        <button aria-label="Cerrar" onClick={close}>
          <X />
        </button>
      </div>
      {mode === "invite" ? (
        <div className="grid gap-4 mt-4">
          <p>
            Comparte este código en privado. Quien lo acepte podrá ver y
            registrar las finanzas de ambos. Vence en 24 horas y reemplaza
            cualquier código anterior.
          </p>
          {token ? (
            <code className="break-all select-all">{token}</code>
          ) : (
            <button
              className="primary"
              onClick={async () => {
                const { data, error } = await db.rpc("new_invite");
                if (error)
                  notify(
                    "Solo quien creó el espacio puede invitar y debe quedar un cupo libre.",
                  );
                else setToken(data);
              }}
            >
              Generar código
            </button>
          )}
        </div>
      ) : (
        <form
          onSubmit={handleSubmit(async (f) => {
            notify("");
            const amount = value.safeParse(f.amount);
            if (!amount.success || (!account && amount.data === 0)) {
              notify(
                "Escribe un monto válido en pesos enteros, máximo 12 cifras.",
              );
              return;
            }
            const common = { household_id: pair.id };
            const { error } = account
              ? await db.from("accounts").insert({
                  ...common,
                  name: f.name.trim(),
                  opening: amount.data,
                  person: Number(f.person),
                  opened: f.day,
                })
              : await db.from("transactions").insert({
                  ...common,
                  id,
                  kind: f.kind,
                  account_id: f.from,
                  destination: move ? f.to : null,
                  amount: amount.data,
                  day: f.day,
                  description: move ? kinds[f.kind] : f.name.trim(),
                  category: move ? kinds[f.kind] : f.category,
                  shared: f.kind === "expense" && f.shared,
                });
            if (error) {
              notify(
                error.code === "23505"
                  ? "Ya existe ese registro. Revisa la lista."
                  : "No se pudo guardar. Revisa los datos, la fecha de apertura y la conexión.",
              );
              return;
            }
            save(f.day);
          })}
        >
          {account ? (
            <>
              <label>
                Titular
                <select {...register("person")}>
                  <option value="1">{pair.first_name}</option>
                  <option value="2">{pair.second_name}</option>
                </select>
              </label>
              <label>
                Nombre de cuenta
                <input
                  required
                  maxLength={50}
                  list="banks"
                  placeholder="Elige o escribe un nombre"
                  {...register("name")}
                />
              </label>
              <datalist id="banks">
                {["Nu", "Davivienda", "Nequi", "Bancolombia", "Efectivo"].map(
                  (b) => (
                    <option value={b} key={b} />
                  ),
                )}
              </datalist>
            </>
          ) : (
            <>
              <label>
                Tipo
                <select {...register("kind")}>
                  {Object.entries(kinds).map(([v, l]) => (
                    <option value={v} key={v}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Cuenta de origen
                <select required {...register("from")}>
                  {accounts.map(item)}
                </select>
              </label>
              {move ? (
                <label>
                  Cuenta de destino
                  <select key={kind + from?.id} required {...register("to")}>
                    <option value="">Selecciona una cuenta</option>
                    {options.map(item)}
                  </select>
                  {!options.length && (
                    <p>
                      Agrega otra cuenta{" "}
                      {kind === "transfer"
                        ? "del mismo titular"
                        : "de tu pareja"}{" "}
                      para continuar.
                    </p>
                  )}
                </label>
              ) : (
                <>
                  <label>
                    Descripción
                    <input required maxLength={120} {...register("name")} />
                  </label>
                  <label>
                    Categoría
                    <select key={kind} required {...register("category")}>
                      <option value="">Selecciona una categoría</option>
                      {(kind === "income"
                        ? [
                            "Salario",
                            "Negocios",
                            "Honorarios",
                            "Comisiones",
                            "Otros",
                          ]
                        : [
                            "Mercado",
                            "Alimentación",
                            "Vivienda",
                            "Servicios",
                            "Transporte",
                            "Salud",
                            "Educación",
                            "Compras",
                            "Entretenimiento",
                            "Suscripciones",
                            "Otros",
                          ]
                      ).map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </label>
                  {kind === "expense" && (
                    <label className="flex gap-2 items-center">
                      <input type="checkbox" {...register("shared")} />
                      Compartido · 50/50
                    </label>
                  )}
                </>
              )}
            </>
          )}
          <label>
            {account ? "Saldo inicial" : "Valor"} en COP
            <input
              required
              inputMode="numeric"
              placeholder="0"
              {...register("amount")}
            />
          </label>
          <label>
            {account ? "Fecha del saldo inicial" : "Fecha"}
            <input type="date" max={today()} required {...register("day")} />
          </label>
          <button
            disabled={isSubmitting || (move && !options.length)}
            className="primary"
          >
            Guardar
          </button>
        </form>
      )}
      {message && <p role="alert">{message}</p>}
    </dialog>
  );
}
