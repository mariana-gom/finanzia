# FINANZIA

Aplicación web de finanzas personales, de pareja y del hogar para Colombia. La primera versión usará español de Colombia, pesos colombianos y la zona horaria de Bogotá.

## Ejecutar en local

Con Node.js 24 y npm, abre una terminal en la carpeta del proyecto. La primera vez instala las dependencias con `npm ci`. Después ejecuta `npm run dev` y abre http://127.0.0.1:3000. Usa Ctrl+C para detener el servidor.

La primera pantalla ejecutable es una simulación de compra. Calcula el ahorro a 3, 6 y 12 meses en el navegador, sin almacenar datos. Todavía no se han integrado Supabase, las cuentas de usuario ni el registro de movimientos.

Para comprobar tipos ejecuta `npm run typecheck`. Para compilar ejecuta `npm run build`.

## Guía de lectura

1. [Arquitectura y experiencia de uso](docs/arquitectura.md) — límites de los módulos, stack y flujo de una operación.
2. [Modelo relacional y privacidad](docs/datos.md) — entidades, permisos, restricciones e índices de PostgreSQL.
3. [Reglas financieras](docs/finanzas.md) — saldos, transferencias, presupuestos, proyecciones y ejemplos de prueba.
4. [Plan de entrega](docs/entregas.md) — alcance por etapa, configuración y condiciones para producción.

La siguiente entrega con Supabase permitirá a una persona registrarse, crear su espacio privado y registrar un movimiento en una cuenta real de Supabase. El primer control de seguridad será demostrar que una segunda persona no puede leerlo ni modificarlo.

El repositorio es público. Mantener fuera de Git los secretos, los comprobantes, los datos de clientes y las copias de bases de datos. Usar únicamente datos sintéticos y marcados como ejemplos en pruebas.
