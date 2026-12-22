export type Person = 1 | 2;
export type Pair = { id: string; first_name: string; second_name: string };
export type Account = {
  id: string;
  person: Person;
  opening: number;
  opened: string;
  name: string;
};
export type Entry = {
  id: string;
  account_id: string;
  destination: string | null;
  kind: "income" | "expense" | "transfer" | "settlement";
  day: string;
  shared: boolean;
  amount: number;
  description: string;
  category: string;
};
export const today = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Bogota" }).format(
    new Date(),
  );
export const money = (n: number) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(n);
export function summarize(
  accounts: Account[],
  entries: Entry[],
  month: string,
  view: number,
) {
  const balances = new Map(
    accounts
      .filter((a) => a.opened.slice(0, 7) <= month)
      .map((a) => [a.id, a.opening]),
  );
  const people = new Map(accounts.map((a) => [a.id, a.person]));
  let income = 0,
    expenses = 0,
    owed = 0;
  const paid = [0, 0, 0],
    rows: Entry[] = [];
  for (const e of entries) {
    const period = e.day.slice(0, 7);
    if (period > month) continue;
    const owner = people.get(e.account_id)!;
    const sign = owner === 1 ? 1 : -1;
    balances.set(
      e.account_id,
      balances.get(e.account_id)! +
        (e.kind === "income" ? e.amount : -e.amount),
    );
    if (e.destination)
      balances.set(e.destination, balances.get(e.destination)! + e.amount);
    // El pagador absorbe el peso sobrante cuando el gasto es impar.
    if (e.shared) owed += sign * Math.floor(e.amount / 2);
    if (e.kind === "settlement") owed += sign * e.amount;
    if (period !== month) continue;
    if (e.shared) paid[owner] += e.amount;
    if (
      view === 3
        ? !e.shared && e.kind !== "settlement"
        : view !== 0 &&
          view !== owner &&
          (!e.destination || people.get(e.destination) !== view)
    )
      continue;
    rows.push(e);
    if (e.kind === "income") income += e.amount;
    if (e.kind === "expense") expenses += e.amount;
  }
  const visible = accounts.filter(
    (a) =>
      balances.has(a.id) && (view === 0 || view === 3 || view === a.person),
  );
  const total = visible.reduce((sum, a) => sum + balances.get(a.id)!, 0);
  return { income, expenses, owed, paid, rows, balances, visible, total };
}
