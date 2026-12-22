import { useState } from "react";
import { db } from "../lib/db";
import { ArrowRight, ChartNoAxesCombined } from "lucide-react";

export function Access({
  setup,
  refresh,
}: {
  setup: boolean;
  refresh: () => void;
}) {
  const [alternate, toggle] = useState(false),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  const label = setup
    ? alternate
      ? "Unirme con código"
      : "Crear espacio compartido"
    : alternate
      ? "Crear cuenta"
      : "Iniciar sesión";
  return (
    <main className="access">
      <div className="identity">
        <ChartNoAxesCombined /> FINANZIA
      </div>
      <div className="sheet">
        <p className="eyebrow">
          {setup ? "Configura tu hogar" : "Finanzas en pareja"}
        </p>
        <h1>{setup ? label : alternate ? "Crea tu cuenta" : "Bienvenido"}</h1>
        <p>
          {setup
            ? "Ambos podrán consultar las cuentas y registrar movimientos de los dos."
            : "Usa tu correo personal para acceder a tus finanzas."}
        </p>
        <form
          key={label}
          onSubmit={async (ev) => {
            ev.preventDefault();
            setBusy(true);
            setMessage("");
            const get = (name: string) =>
              String(new FormData(form).get(name) ?? "").trim();
            const form = ev.currentTarget;
            try {
              if (setup) {
                const { error } = alternate
                  ? await db.rpc("join_pair", { token: get("code") })
                  : await db.rpc("create_pair", {
                      p_first: get("first"),
                      p_second: get("second"),
                    });
                if (error) throw error;
                refresh();
              } else {
                const credentials = {
                  email: get("email"),
                  password: String(new FormData(form).get("password")),
                };
                const { data, error } = alternate
                  ? await db.auth.signUp(credentials)
                  : await db.auth.signInWithPassword(credentials);
                if (error) throw error;
                if (!data.session)
                  setMessage("Revisa tu correo para confirmar el registro.");
              }
            } catch {
              setMessage(
                setup
                  ? "Revisa los nombres o la vigencia del código."
                  : "No fue posible acceder. Verifica tus datos y la conexión con Supabase.",
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          {setup ? (
            alternate ? (
              <label>
                Código de invitación
                <input name="code" required />
              </label>
            ) : (
              <>
                <label>
                  Tu nombre
                  <input
                    name="first"
                    required
                    defaultValue={process.env.NEXT_PUBLIC_FIRST_NAME}
                    maxLength={40}
                  />
                </label>
                <label>
                  Nombre de tu pareja
                  <input
                    name="second"
                    required
                    defaultValue={process.env.NEXT_PUBLIC_SECOND_NAME}
                    maxLength={40}
                  />
                </label>
                <p>
                  Si tu pareja ya creó el espacio, usa su código en lugar de
                  crear otro.
                </p>
              </>
            )
          ) : (
            <>
              <label>
                Correo electrónico
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                />
              </label>
              <label>
                Contraseña
                <input
                  name="password"
                  type="password"
                  autoComplete={alternate ? "new-password" : "current-password"}
                  required
                  minLength={8}
                  placeholder="Mínimo 8 caracteres"
                />
              </label>
            </>
          )}
          {message && <p role="alert">{message}</p>}
          <button disabled={busy} className="primary">
            {label}
            <ArrowRight size={18} />
          </button>
        </form>
        <button
          className="link"
          onClick={() => {
            toggle(!alternate);
            setMessage("");
          }}
        >
          {setup
            ? alternate
              ? "Crear un espacio nuevo"
              : "Tengo un código de invitación"
            : alternate
              ? "Ya tengo cuenta"
              : "Crear mi cuenta"}
        </button>
        {setup && (
          <button className="link" onClick={() => db.auth.signOut()}>
            Cerrar sesión
          </button>
        )}
      </div>
    </main>
  );
}
