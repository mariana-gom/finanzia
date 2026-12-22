# Contrato de cálculo

Estas reglas propuestas permiten escribir pruebas antes de construir las pantallas. Los importes de esta página son ejemplos sintéticos en COP.

## Dinero y tiempo

- Primera versión en pesos enteros. Usar bigint en SQL, cadenas decimales en JSON y BigInt para sumas en TypeScript. Validar límites al convertir para gráficos. Formatear con Intl.NumberFormat de es-CO. Rechazar decimales ambiguos y montos negativos en el formulario. Usar numeric para tasas y redondear al peso al contabilizar cada componente.
- Fecha económica de tipo date en America/Bogota y auditoría en timestamptz. Rango desde el primer día incluido hasta el inicio del periodo siguiente excluido. Los flujos corresponden al intervalo. Los saldos incluyen el histórico hasta el corte. No sumar monedas distintas.
- Solo cuentan movimientos confirmados y vigentes. El futuro pertenece a la agenda. No incluir saldos de apertura como ingresos. Registrar una deuda preexistente mediante apertura negativa. Un desembolso nuevo es una transferencia desde el pasivo a una cuenta líquida.

## Saldos y disponibilidad

Para cada cuenta, sumar al saldo inicial los ingresos y entradas por transferencia y restar los gastos y salidas por transferencia. Una transferencia se representa con una sola fila y dos efectos opuestos en la consulta de saldos. Limitarla a cuentas del mismo espacio y moneda. No publicar cuentas privadas dentro de un espacio compartido.

- **Balance total registrado** = suma de los saldos firmados, incluidos los pasivos negativos. **Deuda pendiente** = suma de las magnitudes de los saldos negativos de cuentas de pasivo. No restarla de nuevo al balance.
- **Flujo neto mensual** = ingresos menos gastos. **Ahorro acumulado en metas** = aportes menos retiros. Reservar dinero para una meta no modifica el patrimonio. Un traslado a una cuenta de ahorro afecta únicamente la ubicación del dinero.
- **Disponible hasta fin de mes** = saldo líquido firmado de efectivo, bancos y billeteras disponibles, menos reservas de metas en esas cuentas, menos obligaciones pendientes hasta fin de mes incluidas las vencidas, menos aportes futuros comprometidos en ese horizonte. Excluir cupos de crédito e ingresos aún no cobrados. Si una obligación se cubre con una reserva ya descontada, descontar solo la diferencia sin cubrir. Una cuota vinculada al calendario se cuenta una sola vez. Mostrar déficit si el resultado es negativo.
- **Presupuesto restante** = suma de topes menos gasto de las categorías presupuestadas. Mostrar aparte el gasto sin presupuesto. No descontar otra vez los topes del disponible. Al evaluar una compra mostrar tanto el disponible posterior como su efecto en la categoría. Si faltan obligaciones por registrar, indicar el límite de la estimación.

## Operaciones especiales

**Tarjetas y préstamos.** Una compra con tarjeta genera gasto y hace más negativo el saldo de la tarjeta. El pago de capital transfiere desde el banco al pasivo. Intereses y cargos generan gasto separado. El pago y sus componentes se corrigen como unidad. La curva de deuda usa el saldo al cierre de cada mes. Si el usuario solo conoce la cuota, pedir el desglose antes de afirmar cuánto capital pagó.

**Pareja.** Distinguir quién pagó de quién asume el coste. Registrar el gasto común una sola vez. En reparto igual usar pesos 1 y 1. En proporcional usar los ingresos que cada persona decidió declarar en el espacio compartido, nunca consultar su espacio personal. Guardar una instantánea de los pesos. Si faltan valores o suman cero, solicitar un acuerdo explícito. Distribuir pesos enteros por mayor residuo, con desempate por UUID. El saldo a favor de cada participante es lo que pagó menos su cuota más compensaciones enviadas menos recibidas. La suma debe ser cero. Una compensación es un registro de liquidación, sin efecto adicional sobre ingresos o gastos. Para el primer alcance, usar cuentas del propio espacio compartido y no replicar el mismo gasto en el personal.

**Presupuestos.** El uso es gasto vigente de categoría y mes dividido por tope positivo. No limitar el valor mostrado a 100 %. Evaluar cruces de 50, 80 y 100 % al guardar o modificar. Serializar por presupuesto y generar una notificación por destinatario, presupuesto y umbral durante el mes. Si se cruzan varios de golpe, agruparlos en un solo aviso visible. Recalcular los dos periodos si cambia la fecha.

**Agenda.** Generar ocurrencias de ingresos, facturas, cuotas, suscripciones y recordatorios. Para el día 31 usar el último día en meses cortos y conservar el ancla original. Un recordatorio no mueve dinero. Confirmar el pago enlaza la ocurrencia y la operación atómicamente. Permitir omitir, reprogramar o cancelar solo eventos futuros.

## Laboratorio y salud

El laboratorio lee una instantánea autorizada y calcula por separado el escenario base y el alternativo a 3, 6 y 12 meses. Cada mes parte de la caja final anterior, suma cobros y desembolsos y resta pagos, cuotas y compras. Modelar viajes y proyectos con flujos puntuales o periódicos, cambios de ingresos y reducciones de gastos desde la fecha elegida. Un ahorro restringe caja disponible y conserva patrimonio. No duplicar cuotas que ya estén en la base. Mostrar supuestos editables y diferencias por mes. Sin tasas o plazos no inferir el coste de un crédito.

Para cuota fija vencida, con capital P, tasa efectiva mensual i y n meses, usar P/n si i es cero y P·i/(1−(1+i)^−n) en otro caso. Convertir tasa efectiva anual con (1+EA)^(1/12)−1. Calcular interés sobre saldo anterior y ajustar el último pago por redondeo. Explicitar cargos excluidos.

Salud financiera será un indicador educativo configurable. Propuesta inicial de seis componentes de igual peso, cada uno limitado a 0–1. Usar el último mes cerrado y comparar cierres consecutivos para patrimonio.

1. Ahorro — flujo neto dividido por 20 % de los ingresos.
2. Endeudamiento — uno menos cuotas exigibles divididas por ingresos.
3. Cobertura de gastos — ingresos divididos por gastos, con máximo de uno.
4. Emergencia — reserva identificada para emergencias dividida por tres meses de gastos esenciales declarados.
5. Presupuestos — proporción de categorías presupuestadas dentro del tope.
6. Patrimonio — uno si creció, medio si se mantuvo y cero si disminuyó.

Puntaje = 100 por la media de componentes válidos, redondeado al entero. Un denominador cero o información incompleta deja el componente sin evaluar. Exigir al menos cuatro componentes y mostrar cobertura, fórmula y causa de cada resultado. Recomendar acciones vinculadas a los componentes más bajos. Validar pesos y objetivos con usuarios antes de publicarlos.

## Ejemplos de aceptación

- Con banco de 1.000.000 y efectivo de 0, transferir 200.000 deja 800.000 y 200.000. Balance 1.000.000, flujos cero. Reintentar o recibir dos solicitudes simultáneas produce el mismo resultado.
- Comprar 120.000 con tarjeta y pagar 50.000 de capital más 5.000 de interés deja deuda de 70.000, salida bancaria de 55.000 y gastos de 125.000.
- Con 900.000 líquidos, 200.000 reservados y una factura de 150.000 quedan 550.000 disponibles. Al pagar la factura bajan la caja y las obligaciones en la misma cuantía. El disponible permanece en 550.000.
- Si A paga 100.001 y la proporción A/B es 60/40, sus cuotas son 60.001 y 40.000. B debe 40.000 a A. Al liquidar, ambos saldos quedan en cero.
- Con tope de 500.000 y gasto de 410.000, mostrar 82 %, 90.000 restantes y cruces del 50 y 80 %. Anular el gasto restaura el tope sin duplicar alertas.
