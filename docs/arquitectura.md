# Arquitectura de FINANZIA

## Decisión principal

Empezar con un monolito modular en Next.js App Router y una base PostgreSQL en Supabase. Las cuentas, pagos y aportes comparten invariantes que requieren una sola transacción SQL. Mantenerlas juntas permite deshacer una operación completa ante cualquier fallo. Un único despliegue web reduce el coste operativo inicial. Separar primero las tareas diferidas si su volumen afecta la latencia de las consultas interactivas.

La unidad de autorización es el **espacio financiero**. Un hogar agrupa personas y espacios. Una misma persona puede tener un espacio privado y participar en varios compartidos. Cada hecho económico pertenece a un único espacio. Inicio agrega únicamente espacios que la sesión puede leer. Los filtros de la interfaz nunca conceden acceso.

## Recorrido de una operación

```mermaid
flowchart LR
  U[Formulario móvil o web] --> A[Server Action]
  A --> V[Sesión verificada y Zod]
  V --> F[Función SQL con permisos del usuario]
  F --> P[(PostgreSQL con RLS)]
  S[Server Component] --> D[Consultas autorizadas]
  D --> P
  P --> D
  D --> S
  S --> U
  V --> B[Storage privado con RLS]
```

1. Un Server Component obtiene la identidad verificada con Supabase SSR y carga los espacios visibles. La capa de acceso a datos valida el filtro solicitado y devuelve solo los campos de la pantalla. Las respuestas financieras son privadas, sin caché compartida.
2. React Hook Form valida con Zod y envía un identificador de operación estable durante los reintentos. El servidor vuelve a validar formato, tamaño, tipos y sesión. Deriva el autor de la sesión y comprueba por separado al responsable seleccionado.
3. Una función PostgreSQL comprueba permisos y referencias, bloquea las filas necesarias en orden de UUID, guarda el movimiento y sus efectos atómicamente y devuelve el identificador. Las restricciones también aplican si se llama directamente a Supabase.
4. La acción devuelve errores de campo o un error seguro con identificador de soporte. Tras el commit actualiza las vistas afectadas. Si falla la conexión después de guardar, se reintenta con la misma clave. La interfaz espera confirmación del servidor para cambiar los saldos.
5. Los avisos por correo salen de una cola persistente después del commit. Los reintentos tienen límite, deduplicación y registro de fallos. La entrega de correo nunca determina si se contabilizó un pago.

## Organización prevista

```text
src/
  app/
    (auth)/                 registro, acceso, recuperación y cambio de clave
    auth/callback/          intercambio del código de sesión
    (privado)/              layout, onboarding y rutas por módulo
    api/                    callbacks externos y respuestas en streaming
  components/ui/            componentes shadcn/ui adaptados
  features/<modulo>/        components, schemas, actions, queries y pruebas
  domain/                   dinero, reparto, periodos y proyecciones puras
  lib/supabase/             clientes SSR y navegador, tipos generados
  lib/server/               autorización, adaptadores y trazabilidad
supabase/
  migrations/               DDL, políticas, funciones y datos de referencia
  tests/                    pruebas SQL de restricciones y aislamiento
tests/e2e/                  recorridos con sesiones independientes
```

Las rutas componen pantallas. Cada módulo expone operaciones y consultas tipadas. El dominio puro no importa React ni clientes de red. PostgreSQL define saldos y agregados contables canónicos. Las proyecciones consumen esos resultados. Los componentes de gráficos solo presentan series calculadas. Las dependencias de servidor se aíslan con server-only.

## Navegación y diseño

- **Inicio** abre el mes actual con selector de periodo y espacio. Priorizar disponible, balance, ingresos, gastos y ahorro. Después mostrar deuda, presupuesto, próximos pagos y movimientos recientes. Recharts presenta ingresos frente a gastos, distribución por categoría y evolución mensual con tabla accesible. Cada cifra abre el detalle con los mismos filtros.
- **Mis finanzas, Pareja y Hogar** reutilizan las mismas vistas filtradas. Pareja incorpora aportes, reparto y saldos entre integrantes. Hogar ofrece categorías domésticas. Una invitación pendiente no muestra datos.
- **Movimientos, Cuentas, Presupuestos, Deudas, Metas y Calendario** comparten selector de espacio, filtros y acción de creación contextual. Mostrar el destino de escritura antes de guardar. En la vista agregada exigir un espacio explícito para cada alta.
- **Laboratorio financiero, Salud financiera, FINANZIA AI y Configuración** ofrecen simulaciones, desglose de indicadores, consultas y gestión de perfil, privacidad, miembros, avisos y apariencia.
- Escritorio con barra lateral. En móvil, accesos a Inicio, Movimientos, Registrar y Más, con el resto de rutas en un panel. Formularios de pantalla completa en móvil, modales breves en escritorio. Confirmar anulaciones e indicar su efecto.
- Tailwind CSS con variables semánticas para esmeralda, azul marino, superficies blancas y grises, modos claro, oscuro y del sistema. Lucide React con etiquetas accesibles. Importes alineados y cifras tabulares. Teclado, foco visible, contraste AA y estados distinguibles sin depender del color.
- Cada ruta contempla carga, primer uso con acción concreta, filtro sin resultados, error recuperable y falta de permiso. Nunca sustituir errores de lectura por un saldo de cero. Ocultar acciones aún no implementadas.

## FINANZIA AI

Un adaptador de servidor separa al proveedor del modelo de las consultas. La herramienta de lectura acepta una intención permitida, periodo, categoría y espacio. El servidor resuelve expresiones como «este mes» en Bogotá y «como pareja» contra membresías vigentes. Si hay varias parejas o falta una cuenta, pide precisión. El modelo no recibe SQL, credenciales, comprobantes ni acceso directo a tablas.

Las respuestas numéricas se construyen con resultados tipados del dominio y muestran periodo, espacio, moneda, supuestos y enlace al detalle. Sin datos suficientes se indica qué falta. Enviar al proveedor solo el mínimo autorizado tras informar al usuario. Tratar descripciones y archivos como datos no confiables. Aplicar límites por usuario y excluir los mensajes de los registros técnicos.

«Hoy gasté 35.000 pesos en gasolina» genera un borrador de gasto por 35 000 COP con Transporte sugerido. Mostrar fecha, cuenta, responsable, método y espacio editables. Guardar un borrador temporal ligado al usuario y a una versión. Solo el botón de confirmación del usuario puede llamar a la acción de alta. Revalidar permisos, caducidad y versión, consumir el borrador y registrar una sola vez en la misma transacción. Cancelar o cerrar no cambia el libro. El modelo carece de herramientas de escritura.

## Referencias técnicas

- [Autenticación y autorización en Next.js](https://nextjs.org/docs/app/guides/authentication)
- [Sesiones de Supabase con Next.js](https://supabase.com/docs/guides/auth/server-side/nextjs)
- [Políticas de PostgreSQL en Supabase](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Control de acceso de Storage](https://supabase.com/docs/guides/storage/security/access-control)
