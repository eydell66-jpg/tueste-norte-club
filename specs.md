## Contexto y Precondiciones
- Solo usuarios con sesión activa en BetterAuth y una suscripción asociada pueden ver y modificar su estado en el Dashboard.
- Las validaciones de tiempo (48h) y conteo anual (6 cambios) deben ejecutarse obligatoriamente en el backend (Worker), nunca solo en el frontend.

## 1. Pausar y Reactivar Suscripción
- **Ubicación:** Dentro club/suscripcion del socio, mostrar el estado actual (`Activa` o `Pausada`) y un botón de acción (`Pausar suscripción` / `Reactivar suscripción`).
- **Confirmación previa:** Al pulsar `Pausar suscripción`, mostrar un diálogo de confirmación explicando que se detendrán los envíos y cobros hasta que vuelva a reactivarla.
- **Restricción de Cooldown (48 horas):**
  - Una vez que el socio pausa o reactiva su suscripción, queda bloqueado para volver a cambiar el estado de pausa durante las siguientes **48 horas exactas** (`last_pause_action_at + 48h`).
  - Mientras esté dentro de esas 48 horas, el botón debe mostrarse deshabilitado e indicar cuándo podrá volver a realizar el cambio.
  - El Worker debe rechazar cualquier petición fuera de plazo con error HTTP `429` o `400`.
- **Reactivación:** Pasadas las 48 horas desde la pausa, el socio puede reactivar la suscripción desde el Dashboard, volviendo a estado `Activa`.

## 2. Cambio de Plan
- **Planes disponibles:** club/suscripcion, el socio puede alternar entre:
  - `Plan Descubrimiento`
  - `Plan Cafetero Serio`
- **Restricción anual (Máximo 6 cambios):**
  - Cada socio puede realizar un máximo de **6 cambios de plan por año natural** (1 de enero al 31 de diciembre).
  - Mostrar en el Dashboard cuántos cambios le quedan disponibles en el año en curso (ej. *"Te quedan 4 de 6 cambios este año"*).
- **Aplicación:** El nuevo plan entra en vigor para el siguiente ciclo de facturación/envío.

## Restricciones / No romper
- No permitir cambiar de plan si la suscripción está en estado `Pausada` (debe reactivarse primero).
- Conservar el historial de pedidos y dirección de envío del socio durante la pausa (pausar nunca equivale a borrar cuenta o dar de baja).
- Garantizar consistencia en SQLite al registrar el cambio de plan y aumentar el contador anual (usar transacción o consulta atómica).

## Modelo de datos (columnas nuevas en `clientes`)

| Columna | Tipo | Para qué |
|---|---|---|
| `pausada_hasta` | timestamp, puede ser nulo | Pausada si es posterior a ahora |
| `ultimo_cambio_pausa` | timestamp, puede ser nulo | Espera de 48 h |
| `plan_siguiente_id` | referencia a `planes`, puede ser nulo | Plan elegido para el próximo ciclo |
| `plan_siguiente_desde` | timestamp, puede ser nulo | Cuándo entra en vigor |
| `cambios_plan` | entero, por defecto 0 | Contador anual |
| `anio_cambios` | entero, puede ser nulo | Año del contador (`Europe/Madrid`) |
```

## Criterios de aceptación
- [ ] Un socio autenticado con BetterAuth visualiza su plan actual, su estado (`Activa` / `Pausada`) y sus cambios anuales restantes en el Dashboard.
- [ ] Al confirmar la pausa, el estado pasa a `Pausada` y se registra `last_pause_action_at`.
- [ ] Si el socio intenta pausar o reactivar antes de que pasen 48 horas desde `last_pause_action_at`, la interfaz lo bloquea y el Worker devuelve error.
- [ ] Pasadas las 48 horas, el socio puede reactivar su suscripción y volver a estado `Activa`.
- [ ] El socio puede cambiar entre `Plan Descubrimiento` y `Plan Cafetero Serio` hasta 6 veces en el mismo año natural.
- [ ] Al llegar a 6 cambios en el año, el Worker rechaza un 7.º intento y la interfaz informa del límite alcanzado.
- [ ] No es posible cambiar de plan mientras `status = 'pausada'`.

## Fuera de alcance
- Cobros y pagos: esta tarea no gestiona facturación, cargos ni reembolsos.
- Baja definitiva de la suscripción.	