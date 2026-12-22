import { useState } from "react";
import Link from "next/link";
import {
  ChartNoAxesCombined,
  LogOut,
  Plus,
  FlaskConical,
  UserPlus,
  RefreshCw,
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
} from "lucide-react";
import {
  summarize,
  money,
  today,
  type Account,
  type Entry,
  type Pair,
} from "../lib/ledger";
import { db } from "../lib/db";
import { Editor, type Mode } from "./editor";

export function Dashboard({
  pair,
  accounts,
  entries,
  refresh,
}: {
  pair: Pair;
  accounts: Account[];
  entries: Entry[];
  refresh: () => void;
}) {
  const [month, select] = useState(today().slice(0, 7)),
    [view, setView] = useState(0),
    [mode, open] = useState<Mode>();
  async function voidEntry(e: Entry) {
    if (
      !window.confirm(
        "¿Anular " +
          e.description +
          " por " +
          money(e.amount) +
          "? Se recalcularán los saldos de ambos.",
      )
    )
      return;
    const { error } = await db.rpc("void_transaction", { movement: e.id });
    if (error)
      window.alert(
        "No se pudo anular. Actualiza la lista antes de reintentar.",
      );
    refresh();
  }
  const names = ["Inicio", pair.first_name, pair.second_name, "Nosotros"];
  const s = summarize(accounts, entries, month, view);
  const account = (id: string) => accounts.find((a) => a.id === id)!;
  const debtor = s.owed > 0 ? 2 : 1;
  return (
    <main className="mx-auto max-w-6xl p-5 md:p-10">
      <header className="flex items-center justify-between gap-4 flex-wrap">
        <div className="identity">
          <ChartNoAxesCombined /> FINANZIA
        </div>
        <div className="flex gap-5 items-center">
          <Link
            className="flex gap-2"
            href="/laboratorio"
            aria-label="Laboratorio"
          >
            <FlaskConical />
            <span className="hidden md:block">Laboratorio</span>
          </Link>
          <button
            aria-label="Invitar a mi pareja"
            title="Invitar a mi pareja"
            onClick={() => open("invite")}
          >
            <UserPlus />
          </button>
          <button aria-label="Actualizar" onClick={refresh}>
            <RefreshCw />
          </button>
          <button aria-label="Cerrar sesión" onClick={() => db.auth.signOut()}>
            <LogOut />
          </button>
        </div>
      </header>
      <nav>
        {names.map((n, i) => (
          <button key={i} aria-pressed={view === i} onClick={() => setView(i)}>
            {n}
          </button>
        ))}
      </nav>
      <div className="flex justify-between items-center gap-3 flex-wrap mb-6">
        <h1>
          {view === 0
            ? "Resumen mensual"
            : view === 3
              ? "Gastos compartidos"
              : names[view]}
        </h1>
        <input
          aria-label="Mes"
          type="month"
          max={today().slice(0, 7)}
          value={month}
          onChange={(e) => {
            if (e.target.value && e.target.validity.valid)
              select(e.target.value);
          }}
        />
      </div>
      <div className="grid md:grid-cols-3 gap-4 mb-5">
        <div className="sheet darkcard">
          <Wallet />
          <p>
            {view === 3
              ? "Compartido este mes"
              : "Saldo al cierre o a la fecha"}
          </p>
          <strong>{money(view === 3 ? s.expenses : s.total)}</strong>
        </div>
        <div className="sheet">
          <ArrowDownLeft color="#008463" />
          <p>{view === 3 ? "Pagó " + names[1] : "Ingresos del mes"}</p>
          <strong>{money(view === 3 ? s.paid[1] : s.income)}</strong>
        </div>
        <div className="sheet">
          <ArrowUpRight color="#c65b42" />
          <p>{view === 3 ? "Pagó " + names[2] : "Gastos pagados"}</p>
          <strong>{money(view === 3 ? s.paid[2] : s.expenses)}</strong>
        </div>
      </div>
      <div className="rounded-2xl bg-emerald-100 p-5 mb-5 text-emerald-950">
        <b>Balance entre los dos · 50/50</b>
        <div>
          {s.owed
            ? names[debtor] +
              " debe " +
              money(Math.abs(s.owed)) +
              " a " +
              names[3 - debtor]
            : "Están a paz y salvo"}
        </div>
        <small>
          Acumulado hasta el mes seleccionado. Usa «Pago entre nosotros» para
          registrar una compensación.
        </small>
      </div>
      <div className="grid md:grid-cols-[2fr_3fr] gap-5 items-start">
        <section className="sheet">
          <div className="section-title">
            <h2>Cuentas</h2>
            <button className="link" onClick={() => open("account")}>
              <Plus size={17} />
              Agregar cuenta
            </button>
          </div>
          {s.visible.map((a) => (
            <div className="line" key={a.id}>
              <div>
                {a.name}
                <p>{names[a.person]}</p>
              </div>
              <b>{money(s.balances.get(a.id)!)}</b>
            </div>
          ))}
          {!s.visible.length && (
            <p>
              Agrega una cuenta con su saldo inicial o revisa el mes
              seleccionado.
            </p>
          )}
        </section>
        <section className="sheet">
          <div className="section-title">
            <h2>Movimientos</h2>
            <button
              className="primary"
              onClick={() => open(accounts.length ? "entry" : "account")}
            >
              <Plus size={17} />
              {accounts.length ? "Registrar" : "Crear primera cuenta"}
            </button>
          </div>
          {!s.rows.length && <p>No hay movimientos para este mes.</p>}
          {s.rows.map((e) => (
            <div className="line" key={e.id}>
              <div>
                {e.description}
                <p>
                  {e.day.slice(8)} · {account(e.account_id).name} ·{" "}
                  {names[account(e.account_id).person]}{" "}
                  {e.shared ? "· 50/50" : ""}
                </p>
                <p>
                  {e.destination
                    ? "→ " +
                      account(e.destination).name +
                      " · " +
                      names[account(e.destination).person]
                    : e.category}
                </p>
              </div>
              <b className={e.kind === "income" ? "text-emerald-700" : ""}>
                {e.kind === "expense" ? "−" : e.kind === "income" ? "+" : ""}
                {money(e.amount)}
                <button
                  className="block ml-auto text-xs text-slate-600 mt-1 font-normal"
                  onClick={() => voidEntry(e)}
                >
                  Anular
                </button>
              </b>
            </div>
          ))}
        </section>
      </div>
      {mode && (
        <Editor
          mode={mode}
          accounts={accounts}
          view={view}
          pair={pair}
          close={() => open(undefined)}
          save={(day) => {
            select(day.slice(0, 7));
            open(undefined);
            refresh();
          }}
        />
      )}
    </main>
  );
}
