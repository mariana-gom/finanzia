import { test, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { loadEnvFile } from "node:process";
loadEnvFile(".env.local");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
test.use({
  launchOptions: { executablePath: process.env.CHROME_BIN },
  viewport: { width: 390, height: 844 },
});
test("dos personas comparten el libro y un tercero queda fuera", async ({
  page,
}) => {
  test.skip(
    url !== "http://127.0.0.1:57321",
    "Solo Supabase local de Finanzia",
  );
  test.setTimeout(45000);
  const password = randomUUID();
  const email = () => "test-" + randomUUID() + "@example.com";
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const label = (name: string) => page.getByLabel(name);
  page.on("pageerror", (e) => console.error(e.message));
  await page.goto("http://127.0.0.1:3000");
  await button("Crear mi cuenta").click({ timeout: 8000 });
  await label("Correo electrónico").fill(email());
  await label("Contraseña").fill(password);
  await button("Crear cuenta").click();
  await label("Tu nombre").fill("Persona A");
  await label("Nombre de tu pareja").fill("Persona B");
  await button("Crear espacio compartido").click({ timeout: 6000 });
  for (const [person, bank] of [
    ["1", "Nu"],
    ["2", "Nequi"],
  ]) {
    await button("Agregar cuenta").click({ timeout: 5000 });
    await label("Titular").selectOption(person);
    await label("Nombre de cuenta").fill(bank);
    await label("Saldo inicial en COP").fill("500.000");
    await button("Guardar").click();
    await expect(
      page.locator("section .line").filter({ hasText: bank }),
    ).toBeVisible();
  }
  await button("Nosotros").click();
  await button("Registrar").click();
  await label("Cuenta de origen").selectOption({ label: "Nu · Persona A" });
  await label("Descripción").fill("Prueba mercado");
  await label("Categoría").selectOption({ label: "Mercado" });
  await label("Valor en COP").fill("100.000");
  await button("Guardar").click();
  await expect(
    page.getByText(/Persona B debe .*50.000 a Persona A/),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByText(/Persona B debe .*50.000 a Persona A/),
  ).toBeVisible();
  await button("Registrar").click();
  await label("Tipo").selectOption("settlement");
  await label("Cuenta de origen").selectOption({ label: "Nequi · Persona B" });
  await label("Cuenta de destino").selectOption({ label: "Nu · Persona A" });
  await label("Valor en COP").fill("50000");
  await button("Guardar").click();
  await expect(page.getByText("Están a paz y salvo")).toBeVisible();
  await expect(page.getByText(/900.000/)).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await button("Invitar a mi pareja").click();
  await button("Generar código").click();
  const token = await page.locator("code").innerText({ timeout: 5000 });
  const other = async () => {
    const client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error } = await client.auth.signUp({ email: email(), password });
    expect(error).toBeNull();
    return client;
  };
  const partner = await other();
  expect((await partner.rpc("join_pair", { token })).error).toBeNull();
  const { data } = await partner.from("transactions").select("*");
  expect(data).toHaveLength(2);
  const third = await other();
  expect((await third.rpc("join_pair", { token })).error).toBeTruthy();
  expect((await third.from("accounts").select("*")).data).toEqual([]);
  expect((await third.from("transactions").select("*")).data).toEqual([]);
  expect(
    (await third.rpc("void_transaction", { movement: data![0].id })).error,
  ).toBeTruthy();
  await button("Cerrar").click();
  page.once("dialog", (dialog) => dialog.accept());
  await button("Anular").first().click();
  await expect(
    page.getByText(/Persona B debe .*50.000 a Persona A/),
  ).toBeVisible();
  expect(
    (
      await third
        .from("accounts")
        .insert({
          household_id: data![0].household_id,
          person: 1,
          name: "Test",
          opening: 0,
        })
    ).error,
  ).toBeTruthy();
});
