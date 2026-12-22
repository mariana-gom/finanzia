# FINANZIA

Aplicación web de finanzas personales, de pareja y del hogar para Colombia. La primera versión usará español de Colombia, pesos colombianos y la zona horaria de Bogotá.

**Etapa 1 · Diseño técnico.** El repositorio contiene decisiones de arquitectura y criterios de aceptación. La aplicación, las migraciones y las integraciones quedan para las siguientes etapas. Todavía no hay un servidor que levantar.

## Guía de lectura

1. [Arquitectura y experiencia de uso](docs/arquitectura.md) — límites de los módulos, stack y flujo de una operación.
2. [Modelo relacional y privacidad](docs/datos.md) — entidades, permisos, restricciones e índices de PostgreSQL.
3. [Reglas financieras](docs/finanzas.md) — saldos, transferencias, presupuestos, proyecciones y ejemplos de prueba.
4. [Plan de entrega](docs/entregas.md) — alcance por etapa, configuración y condiciones para producción.

La primera entrega ejecutable permitirá a una persona registrarse, crear su espacio privado y registrar un movimiento en una cuenta real de Supabase. El primer control de seguridad será demostrar que una segunda persona no puede leerlo ni modificarlo.

El repositorio es público. Mantener fuera de Git los secretos, los comprobantes, los datos de clientes y las copias de bases de datos. Usar únicamente datos sintéticos y marcados como ejemplos en pruebas.
