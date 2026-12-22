# FINANZIA

Aplicación web de finanzas personales, de pareja y del hogar para Colombia. La primera versión usará español de Colombia, pesos colombianos y la zona horaria de Bogotá.

## Versión local para dos personas

El hogar tiene dos titulares y ambos pueden consultar las cuentas de los dos, registrar movimientos y anularlos con confirmación. Los apartados individuales filtran por titular de la cuenta, sin duplicar el libro. Nosotros muestra gastos compartidos y compensaciones. El reparto es 50/50. Cuando hay un peso sobrante, lo asume quien pagó. Las compensaciones se acumulan hasta el mes seleccionado. Ni las transferencias propias ni las compensaciones cuentan como ingresos o gastos.

Los saldos se ingresan manualmente a una fecha de apertura. Registrar solo movimientos posteriores al saldo ingresado para evitar duplicados. La conexión bancaria, la recuperación de contraseña, la entrega de invitaciones por correo y el despliegue público siguen pendientes. El simulador en /laboratorio es independiente.

## Ejecutar en local

Usar Node.js 24, pnpm 12 y Docker. Desde la raíz del repositorio, en la primera instalación ejecutar los siguientes comandos.

```sh
pnpm install --frozen-lockfile
pnpm db:start
pnpm exec supabase status -o env | awk -F= '/^API_URL=/{print "NEXT_PUBLIC_SUPABASE_URL=" $2} /^PUBLISHABLE_KEY=/{print "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=" $2}' > .env.local
pnpm dev
```

El tercer comando crea .env.local solo para una instalación nueva. Si ya existe, conservarlo. El proyecto local usa el puerto 57321. Al volver a trabajar, con Docker abierto, usar `pnpm db:start` si Supabase está detenido y `pnpm dev` para arrancar Next.js. Abrir http://127.0.0.1:3000. Detener Next con Ctrl+C y Supabase con `pnpm db:stop`. Para aplicar nuevas migraciones locales usar `pnpm exec supabase migration up --local`.

1. Crear la primera cuenta de usuario y elegir Crear espacio compartido. Escribir los dos nombres.
2. Agregar cuentas y sus saldos iniciales. Seleccionar Registrar para ingresar un movimiento. En gastos, marcar Compartido para incluirlo en el reparto.
3. Usar el icono de persona con signo más para generar el código de invitación. Solo se puede usar una vez durante 24 horas. Cualquier persona que tenga el código podrá unirse si queda cupo. Compartirlo en privado.
4. Desde una ventana privada del mismo Mac, la segunda persona se registra con otro correo y elige Tengo un código de invitación. No debe crear otro hogar. Pulsar Actualizar para ver los registros de la otra sesión.

Usar solo datos de prueba en el entorno de desarrollo. La confirmación de correo está deshabilitada en Supabase local. Cada usuario solo puede pertenecer a un hogar. Aún no hay revocación desde la interfaz. El acceso desde dos dispositivos requiere un despliegue con Supabase remoto y configuración de seguridad de producción.

## Verificación

Ejecutar `pnpm test`, `pnpm typecheck` y `pnpm build`. Con el entorno local en ejecución, instalar Chromium con `pnpm exec playwright install chromium` y ejecutar `pnpm test:e2e`. La prueba crea usuarios sintéticos independientes en Supabase local. Comprueba persistencia, reparto, compensación, anulación, invitación y aislamiento de terceros.

## Guía de lectura

1. [Arquitectura y experiencia de uso](docs/arquitectura.md) — límites de los módulos, stack y flujo de una operación.
2. [Modelo relacional y privacidad](docs/datos.md) — entidades, permisos, restricciones e índices de PostgreSQL.
3. [Reglas financieras](docs/finanzas.md) — saldos, transferencias, presupuestos, proyecciones y ejemplos de prueba.
4. [Plan de entrega](docs/entregas.md) — alcance por etapa, configuración y condiciones para producción.

Los documentos describen el diseño objetivo. Esta primera versión implementa un hogar con visibilidad mutua acordada y dos titulares. Los espacios privados independientes del diseño general quedan para una ampliación posterior.

El repositorio es público. Mantener fuera de Git los secretos, los comprobantes, los datos de clientes y las copias de bases de datos. Usar únicamente datos sintéticos y marcados como ejemplos en pruebas.
