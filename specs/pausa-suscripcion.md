# Spec: pausa de la suscripción y cambio de plan

## Contexto y precondiciones
- Algunos socios no quieren café un mes (vacaciones o porque les queda). Hoy se apunta a mano.
- Solo un usuario con sesión activa en Better Auth y una fila en `clientes` puede ver y modificar su suscripción.
- El cliente se busca por `session.user.id`, nunca por un dato enviado en la petición.
- Todas las validaciones se hacen en el backend (Worker), no solo en la interfaz.
- Zona horaria de fechas y plazos: `Europe/Madrid`.

## Objetivo
Que cada socio pueda pausar y reactivar su suscripción, o cambiar de plan, desde `/club/suscripcion` sin darse de baja.

### Portada
- El resumen de la suscripción de la portada muestra el plan real del socio (`Descubrimiento` o `Cafetero serio`), no un texto fijo.

## Requisitos

### Pausar y reactivar
- La página muestra el estado (`Activa` / `Pausada`) y el botón `Pausar suscripción` o `Reactivar suscripción`.
- Antes de pausar, un diálogo de confirmación explica que se detendrán los envíos.
- La pausa dura como máximo 3 meses seguidos. Después, la suscripción se reactiva sola.
- Mientras está pausada, la página muestra la fecha de reactivación automática.
- Tras pausar o reactivar hay que esperar 48 horas para volver a hacerlo. El botón se deshabilita e indica cuándo se podrá.

### Cambio de plan
- Los planes se llaman `Descubrimiento` y `Cafetero serio`.
- Si hay un plan pendiente y el socio elige el actual, se cancela el pendiente, sin gastar ni devolver cambios.
- Máximo 6 cambios por año natural. La página muestra cuántos quedan.
- Elegir el plan que ya está activo o pendiente no cuenta como cambio.
- No se puede cambiar de plan con la suscripción pausada.
- La página muestra el plan actual y, si hay uno pendiente, el nuevo y su fecha.

### Fecha de corte
- Un cambio de plan hecho hasta el día 25 a las 23:59 (`Europe/Madrid`) entra en vigor el día 1 del mes siguiente. Después, el día 1 del otro mes.
- La pausa solo cambia el estado de la suscripción. Los pedidos ya creados no se modifican.

### Errores del backend
| Caso | Código |
|---|---|
| Sin sesión | 401 |
| Sin suscripción | 404 |
| Plan no válido | 400 |
| Cambiar de plan estando pausada, pausar si ya está pausada o reactivar si está activa | 409 |
| Antes de 48 h o límite de 6 cambios alcanzado | 429 |

## Modelo de datos (columnas nuevas en `clientes`)

| Columna | Tipo | Para qué |
|---|---|---|
| `pausada_hasta` | timestamp, nulo permitido | Pausada si es posterior a ahora |
| `ultimo_cambio_pausa` | timestamp, nulo permitido | Espera de 48 h |
| `plan_siguiente_id` | referencia a `planes`, nulo permitido | Plan pendiente |
| `plan_siguiente_desde` | timestamp, nulo permitido | Cuándo entra en vigor |
| `cambios_plan` | entero, por defecto 0 | Contador anual |
| `anio_cambios` | entero, nulo permitido | Año del contador |

- No se crea una tabla nueva.
- Los límites se comprueban en el mismo `UPDATE` que guarda el cambio, para que dos peticiones simultáneas no los salten.

## Criterios de aceptación
- [ ] El socio ve su plan, su estado y los cambios que le quedan.
- [ ] Al confirmar la pausa, pasa a `Pausada` y ve la fecha de reactivación.
- [ ] Pasadas las 48 horas, puede reactivar y vuelve a `Activa`.
- [ ] Cumplidos 3 meses, figura como `Activa` sin hacer nada.
- [ ] Antes de 48 horas, el botón está deshabilitado y el backend responde 429.
- [ ] El séptimo cambio de plan del año se rechaza con 429.
- [ ] Con 5 cambios hechos, dos peticiones simultáneas no llegan a 7.
- [ ] En un año nuevo (hora de España), vuelve a tener 6 cambios.
- [ ] Cambiar de plan estando pausada responde 409.
- [ ] Un plan inexistente responde 400.
- [ ] Sin sesión responde 401.
- [ ] Un socio no puede modificar la suscripción de otro.
- [ ] La pausa conserva el historial de pedidos y los datos del socio.

## Fuera de alcance
- Cobros, pagos y reembolsos.
- Baja definitiva de la suscripción.
