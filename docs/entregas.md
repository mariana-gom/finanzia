# Entregas y preparación operativa

## Secuencia propuesta

Cada entrega añade rutas funcionales sobre migraciones reproducibles. Las ramas de trabajo parten de main tras integrar la entrega anterior. No habilitar controles de etapas pendientes.

1. **Arquitectura.** Documentar el alcance, el aislamiento y los contratos de cálculo. Estado inicial del repositorio vacío, sin código ni infraestructura que migrar.
2. **Primer recorrido privado.** Crear Next.js con TypeScript estricto, Tailwind y shadcn/ui. Configurar Supabase local, migraciones, CI, SSR, registro, verificación, acceso, cierre de sesión y recuperación. Alta reanudable de perfil, confirmación de COP, espacio personal, categorías, cuenta y primer ingreso o gasto. Mostrar saldo e historial tras recargar. Repetir el alta no duplica el espacio. Probar que otro usuario no puede leer ni escribir esos datos ni por API directa.
3. **Libro personal e Inicio.** Completar consulta, edición, anulación confirmada, comprobantes, gestión de cuentas y tarjetas, transferencias, filtros y gráficos de flujo y distribución. Conciliar los totales con los movimientos y verificar reintentos, cambios de mes, fallos parciales y edición concurrente.
4. **Planificación.** Presupuestos y alertas, agenda, deudas, pagos, metas, aportes y gráficos históricos. Completar el panel de disponibilidad. Añadir al onboarding ingresos periódicos, gastos fijos, primer presupuesto y primera meta, todos revisables. Probar que pagar una cuota no genere un gasto duplicado.
5. **Pareja y hogar.** Invitación opcional y creación de hogar desde el onboarding o Configuración. Añadir integrantes, permisos, aportes y reparto. Probar vencimiento, revocación, aceptación simultánea y privacidad con dos integrantes y un tercero. Verificar que el consolidado contabilice cada movimiento una vez.
6. **Laboratorio y salud.** Validar fórmulas y proyecciones con casos conocidos. Comparar el libro antes y después de simular. Explicar componentes ausentes y distinguir siempre cifras previstas de confirmadas.
7. **FINANZIA AI.** Primero consultas de solo lectura, después borradores confirmables. Probar preguntas por mes, pareja, categoría, ahorro, obligaciones y compras. Verificar ambigüedad, falta de datos, instrucciones maliciosas en descripciones, permisos revocados y doble confirmación.
8. **Salida a producción.** Superar el control operativo y de privacidad descrito abajo. Seguridad y pruebas forman parte de todas las entregas.

## Base técnica verificada

Resolución de referencia del 21 de diciembre de 2026 con Node.js 24.21.0 y npm 11.19.0. npm resolvió el árbol con --strict-peer-deps y --package-lock-only en un directorio temporal. Esta comprobación cubre dependencias declaradas. Falta ejecutar compilación y pruebas del proyecto al crearlo.

- Next.js 16.5.3, React y React DOM 19.3.1, TypeScript 7.1.2.
- Tailwind CSS y @tailwindcss/postcss 4.3.5, CLI shadcn 4.24.1, lucide-react 1.94.0, Recharts 3.11.3.
- @supabase/ssr 0.12.7 y @supabase/supabase-js 2.121.0.
- React Hook Form 7.94.0, @hookform/resolvers 7.0.24 y Zod 4.6.7.

Revalidar versiones estables al iniciar la etapa 2, guardar package-lock.json y usar npm ci en CI. Versionar los componentes generados por shadcn/ui. Verificar tipado, compilación de producción e hidratación de formularios y gráficos antes de adoptar actualizaciones.

## Servicios externos

1. Para desarrollo usar Supabase CLI con Docker y correo local. Crear proyectos independientes para pruebas remotas y producción. Aplicar migraciones en orden, generar tipos desde el esquema y verificar que una base vacía se reconstruye sin cambios manuales.
2. Definir en el entorno local ignorado por Git y en el gestor de secretos del despliegue NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. Son la URL y el identificador publicable del cliente. La autorización depende de la sesión y RLS. Mantener DATABASE_URL y credenciales de migración exclusivamente en CI protegido. Las operaciones de usuario no requieren service_role.
3. Configurar APP_URL por entorno, Site URL y lista exacta de redirecciones de Auth para confirmación y recuperación. Validar destinos internos. Renovar cookies con el mecanismo SSR de Next.js y verificar identidad en cada lectura y mutación protegida. Limitar intentos y usar mensajes que eviten enumerar cuentas.
4. Configurar SMTP de Auth y un remitente verificado para invitaciones. Guardar la clave del proveedor de correo solo en el proceso de entrega. Crear el bucket privado receipts y sus políticas mediante migraciones. Ejecutar agenda y cola con un proceso autenticado de privilegios mínimos.
5. Elegir proveedor de IA después de revisar tratamiento y conservación de datos. Configurar AI_API_KEY y AI_MODEL solo en servidor. Mantener el módulo desactivado si falta configuración. Ninguna clave privada debe tener prefijo NEXT_PUBLIC_.

## Control de salida

- CI por cambio con ESLint, TypeScript, Vitest para dominio, pgTAP para RLS e integridad, Playwright en móvil y escritorio y build de producción. Probar sesiones sin autenticar, titular, lector, editor, miembro revocado y tercero. Incluir aislamiento de archivos y consultas agregadas.
- Revisar accesibilidad, navegación por teclado, contraste, dispositivos estrechos y redes lentas. Medir tiempos de respuesta y planes SQL con historiales grandes sintéticos. Mantener paginación y límites de tamaño.
- Aislar entornos y secretos. Verificar origen de escrituras, cookies seguras en producción, cabeceras de seguridad y límites de frecuencia. Registrar identificadores de trazas y errores sanitizados, sin importes, tokens, correos, descripciones ni archivos.
- Definir retención, exportación y eliminación de datos, consentimiento y tratamiento de información compartida con revisión jurídica para Colombia. Validar las condiciones de los proveedores antes de recibir datos reales.
- Acordar objetivos de recuperación, respaldar PostgreSQL y objetos privados por separado y ensayar restauración y conciliación. Probar despliegues compatibles con el esquema anterior, migraciones progresivas y reversión. Alertar por fallos de autenticación, errores de conciliación, cola atrasada o tareas omitidas.
