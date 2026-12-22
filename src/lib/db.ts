import { createClient } from "@supabase/supabase-js";
import type { Pair, Account, Entry } from "./ledger";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const configured = Boolean(url && key);
export const db = configured ? createClient(url!, key!) : null!;
export async function readLedger() {
  const { data: pair, error } = await db
    .from("households")
    .select("*")
    .maybeSingle<Pair>();
  if (error) throw error;
  const accounts: Account[] = [],
    entries: Entry[] = [];
  if (pair) {
    for (let i = 0; ; i += 500) {
      const { data, error } = await db
        .from("accounts")
        .select("*")
        .order("name")
        .order("id")
        .range(i, i + 499);
      if (error) throw error;
      accounts.push(...data);
      if (data.length < 500) break;
    }
    for (let i = 0; ; i += 500) {
      const { data, error } = await db
        .from("transactions")
        .select("*")
        .is("voided_at", null)
        .order("day", { ascending: false })
        .order("created_at", { ascending: false })
        .order("id")
        .range(i, i + 499);
      if (error) throw error;
      entries.push(...data);
      if (data.length < 500) break;
    }
  }
  return { pair, accounts, entries };
}
