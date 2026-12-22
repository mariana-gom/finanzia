"use client";
import { useEffect, useState } from "react";
import { configured, db, readLedger } from "../lib/db";
import { Access } from "../components/access";
import { Dashboard } from "../components/dashboard";

export default function Home() {
  const [user, setUser] = useState<string | null>(),
    [revision, reload] = useState(0);
  const [ledger, setLedger] = useState<
    Awaited<ReturnType<typeof readLedger>> & { uid: string }
  >();
  const [error, setError] = useState(false);
  useEffect(() => {
    if (!configured) return;
    const { data } = db.auth.onAuthStateChange((event, session) => {
      setUser(session?.user.id ?? null);
      if (event === "SIGNED_OUT") {
        setLedger(undefined);
        setError(false);
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (!user) return;
    let active = true;
    setError(false);
    readLedger()
      .then((data) => {
        if (active) setLedger({ ...data, uid: user });
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [user, revision]);
  const refresh = () => reload((n) => n + 1);
  if (!configured)
    return (
      <main className="access">
        Falta conectar Supabase. Consulta la configuración en el README.
      </main>
    );
  if (error)
    return (
      <main className="access">
        No se pudieron cargar tus finanzas.
        <button className="primary" onClick={refresh}>
          Reintentar
        </button>
      </main>
    );
  if (user === undefined || (user && ledger?.uid !== user))
    return <main className="access">Cargando FINANZIA…</main>;
  if (!user || !ledger?.pair)
    return <Access key={user || "auth"} setup={!!user} refresh={refresh} />;
  return (
    <Dashboard
      key={user}
      pair={ledger.pair}
      accounts={ledger.accounts}
      entries={ledger.entries}
      refresh={refresh}
    />
  );
}
