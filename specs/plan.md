# Plan de implementación: pausa de la suscripción y cambio de plan

Basado en [specs/pausa-suscripcion.md](./pausa-suscripcion.md) (commit `6058671`) y en el estado actual de la rama `feature/pausa-suscripcion` ya actualizada con `cloudflare`.

---

## 1. Estado actual del repositorio

- **Base de datos y runtime**: Cloudflare D1 (`tueste-norte-db`, binding `DB`) mediante [`db/index.ts`](../db/index.ts) (`getDb()` con `drizzle-orm/d1` y `getCloudflareContext({ async: true })`).
- **Configuración de Cloudflare y migraciones**:
  - [`wrangler.jsonc`](../wrangler.jsonc): `migrations_dir: "drizzle"`, `database_name: "tueste-norte-db"`.
  - [`drizzle.config.ts`](../drizzle.config.ts): `dialect: 'sqlite'`, `schema: './db/schema.ts'`, `out: './drizzle'` (sin `dbCredentials`; las migraciones se generan con `drizzle-kit generate` y se aplican con `wrangler d1 migrations apply`).
  - Migración inicial existente: [`drizzle/0000_acoustic_redwing.sql`](../drizzle/0000_acoustic_redwing.sql) (incluye `clientes_user_id_unique`).
- **Autenticación y sesión**:
  - [`lib/auth.ts`](../lib/auth.ts) (`getAuth()` con Better Auth y hook que crea la fila en `clientes` al registrarse).
  - [`lib/session.ts`](../lib/session.ts) (`getSession()`).
  - [`app/club/layout.tsx`](../app/club/layout.tsx): ya protege `/club/*` con `<Suspense>` y redirige a `/login` si no hay sesión.
- **UI existente**:
  - [`app/club/page.tsx`](../app/club/page.tsx): ya enlaza a `/club/suscripcion`.
  - [`app/club/suscripcion/page.tsx`](../app/club/suscripcion/page.tsx): ya muestra plan actual, descripción, precio, gramos y fecha de alta filtrando por `session.user.id`.
- **Scripts disponibles** ([`package.json`](../package.json)): `dev`, `build`, `start`, `lint`, `preview`, `deploy`, `cf-typegen`.
- **Planes definidos en la spec**: `Descubrimiento` y `Cafetero serio`. En el backend se valida siempre por `planId` existente en la tabla `planes` (no por texto fijo).
- **Configuración Next.js** ([`next.config.ts`](../next.config.ts)): Next.js `16.5.1` con `initOpenNextCloudflareForDev()`; `cacheComponents` no está activado.

---

## 2. Decisiones técnicas clave

1. **Unidades de timestamp en SQLite/D1**:
   - Drizzle `{ mode: 'timestamp' }` (como `clientes.fecha_alta`) almacena **segundos Unix** (`integer`).
   - En las comparaciones SQL dentro de los `UPDATE` atómicos se usarán siempre segundos Unix (`Math.floor(now.getTime() / 1000)` o parámetros tipados de Drizzle), nunca milisegundos (a diferencia de las tablas de Better Auth, que usan `unixepoch('subsecond') * 1000`).

2. **Zona horaria de negocio (`Europe/Madrid`)**:
   - El año civil (`anio_cambios`), la fecha de corte (día 25 a las 23:59:59) y el cálculo de los 3 meses de pausa se calculan siempre en `Europe/Madrid` (mediante `Intl.DateTimeFormat` con `timeZone: 'Europe/Madrid'`).
   - `2026-12-31T23:30:00Z` corresponde ya al año `2027` en `Europe/Madrid`.
   - En la suma de 3 meses naturales se ajusta fin de mes (p. ej. 30 de noviembre + 3 meses → 28 o 29 de febrero).

3. **Evaluación perezosa (sin cron jobs)**:
   - **Pausa**: la suscripción está `Pausada` si y solo si `pausada_hasta IS NOT NULL && pausada_hasta > now`. Pasados los 3 meses, figura automáticamente como `Activa` sin ejecutar ningún proceso.
   - **Plan pendiente**: si `plan_siguiente_id IS NOT NULL && plan_siguiente_desde <= now`, el plan efectivo actual pasa a ser `plan_siguiente_id` y no hay plan pendiente visible. Al realizarse el próximo cambio real de plan, el mismo `UPDATE` consolida `plan_id` con el plan ya efectivo.

4. **Route Handlers para la API del Worker**:
   - Se exponen endpoints HTTP bajo `app/api/club/suscripcion/` para devolver exactamente los códigos de estado de la spec (`401`, `404`, `400`, `409`, `429`) y facilitar pruebas de concurrencia:
     - `GET /api/club/suscripcion`
     - `POST /api/club/suscripcion/pausar`
     - `POST /api/club/suscripcion/reactivar`
     - `POST /api/club/suscripcion/plan`
   - El cliente se resuelve **siempre** a partir de `session.user.id`. Cualquier `userId`, `clienteId` o `email` enviado en body o query string se ignora por completo.

5. **Concurrencia y `UPDATE` atómicos**:
   - **Pausar**:
     ```sql
     UPDATE clientes
     SET
       pausada_hasta = :pausaHasta,
       ultimo_cambio_pausa = :ahora
     WHERE user_id = :sessionUserId
       AND (pausada_hasta IS NULL OR pausada_hasta <= :ahora)
       AND (ultimo_cambio_pausa IS NULL OR ultimo_cambio_pausa <= :ahoraMenos48h)
     RETURNING id, pausada_hasta, ultimo_cambio_pausa;
     ```
     Si devuelve 0 filas, un `SELECT` distingue `404` (sin cliente), `409` (ya pausada) o `429` (antes de 48 h).

   - **Reactivar**:
     ```sql
     UPDATE clientes
     SET
       pausada_hasta = NULL,
       ultimo_cambio_pausa = :ahora
     WHERE user_id = :sessionUserId
       AND pausada_hasta IS NOT NULL
       AND pausada_hasta > :ahora
       AND (ultimo_cambio_pausa IS NULL OR ultimo_cambio_pausa <= :ahoraMenos48h)
     RETURNING id, pausada_hasta, ultimo_cambio_pausa;
     ```
     Si devuelve 0 filas, un `SELECT` distingue `404` (sin cliente), `409` (ya activa) o `429` (antes de 48 h).

   - **Cambio de plan (`POST /api/club/suscripcion/plan`)** — 4 casos según plan efectivo actual y pendiente:
     1. Sin pendiente y `planId === planActualId`: **no-op**, responde `200` sin tocar la BD ni gastar cambios.
     2. Con pendiente vigente y `planId === planPendienteId`: **no-op**, responde `200` sin tocar la BD ni gastar cambios.
     3. Con pendiente vigente y `planId === planActualId`: **cancela el pendiente** sin gastar ni devolver cambios (`UPDATE` atómico que exige no estar pausada):
        ```sql
        UPDATE clientes
        SET
          plan_siguiente_id = NULL,
          plan_siguiente_desde = NULL
        WHERE user_id = :sessionUserId
          AND (pausada_hasta IS NULL OR pausada_hasta <= :ahora)
          AND plan_id = :planId
          AND plan_siguiente_id IS NOT NULL
          AND plan_siguiente_desde > :ahora
        RETURNING id, plan_id, plan_siguiente_id, plan_siguiente_desde, cambios_plan, anio_cambios;
        ```
        Si devuelve 0 filas, un `SELECT` distingue `404` o `409` (si se pausó concurrentemente o cambió el estado); en caso contrario no consume cambios.
     4. Cambio real a otro plan (`planId !== planActualId && planId !== planPendienteId`): **un único `UPDATE` atómico** comprueba no estar pausada y el límite anual de 6 cambios (con reinicio automático en año nuevo según `Europe/Madrid`), y consolida el plan si había uno pendiente ya vencido:
        ```sql
        UPDATE clientes
        SET
          plan_id = CASE
            WHEN plan_siguiente_id IS NOT NULL AND plan_siguiente_desde <= :ahora
              THEN plan_siguiente_id
            ELSE plan_id
          END,
          plan_siguiente_id = :planId,
          plan_siguiente_desde = :fechaEfectiva,
          cambios_plan = CASE
            WHEN anio_cambios = :anioMadrid THEN cambios_plan + 1
            ELSE 1
          END,
          anio_cambios = :anioMadrid
        WHERE user_id = :sessionUserId
          AND (pausada_hasta IS NULL OR pausada_hasta <= :ahora)
          AND (
            anio_cambios IS NULL
            OR anio_cambios <> :anioMadrid
            OR cambios_plan < 6
          )
        RETURNING id, plan_id, plan_siguiente_id, plan_siguiente_desde, cambios_plan, anio_cambios;
        ```
        Si devuelve 0 filas, un `SELECT` distingue `404` (sin cliente), `409` (pausada) o `429` (límite de 6 alcanzado).

   - Nota: las columnas `pedidos` y el resto de datos de `clientes` (`nombre`, `email`, `user_id`, `fecha_alta`) nunca se modifican.

6. **Nota sobre la spec al cancelar el plan pendiente**:
   - Si el socio está pausado, cualquier petición a `/plan` responde `409` (incluyendo intentar cancelar un pendiente o elegir el plan actual), cumpliendo la regla general "no se puede cambiar de plan con la suscripción pausada".

---

## 3. Plan paso a paso (1 commit por paso)

### Commit 1 — `db: añadir columnas de pausa y cambio de plan en clientes`
- **Archivos**: `db/schema.ts`, `drizzle/0001_*.sql`, `drizzle/meta/*`.
- **Qué hacer**:
  - Añadir en `clientes` las 6 columnas indicadas en la spec (sin crear tablas nuevas):
    - `pausadaHasta`: `integer('pausada_hasta', { mode: 'timestamp' })` (nullable)
    - `ultimoCambioPausa`: `integer('ultimo_cambio_pausa', { mode: 'timestamp' })` (nullable)
    - `planSiguienteId`: `integer('plan_siguiente_id').references(() => planes.id)` (nullable)
    - `planSiguienteDesde`: `integer('plan_siguiente_desde', { mode: 'timestamp' })` (nullable)
    - `cambiosPlan`: `integer('cambios_plan').notNull().default(0)`
    - `anioCambios`: `integer('anio_cambios')` (nullable)
  - Añadir relación opcional `planSiguiente` en `clientesRelations` si ayuda a las consultas.
  - Generar la migración con `npx drizzle-kit generate`.
  - Verificar que `drizzle/0001_*.sql` solo contenga `ALTER TABLE clientes ADD ...` (sin recrear tablas ni tocar `pedidos` ni `clientes_user_id_unique`).
- **Verificación**: revisar el SQL generado y aplicar en D1 local (`wrangler d1 migrations apply tueste-norte-db --local`).

### Commit 2 — `lib: reglas y cálculos de fechas de suscripción (Europe/Madrid)`
- **Archivos**: `lib/suscripcion.ts` (y opcionalmente `lib/suscripcion-db.ts` para el lector común de servidor).
- **Qué hacer**:
  - Constantes: `MAX_CAMBIOS_ANIO = 6`, `ESPERA_PAUSA_SEGUNDOS = 48 * 3600`, `TZ_NEGOCIO = 'Europe/Madrid'`.
  - Funciones puras:
    - `getAnioMadrid(now: Date): number`
    - `calcularFechaEfectivaPlan(now: Date): Date` (hasta el día 25 a las 23:59:59 en `Europe/Madrid` → día 1 del mes siguiente a las 00:00 `Europe/Madrid`; después → día 1 del mes siguiente al siguiente a las 00:00 `Europe/Madrid`).
    - `calcularPausaHasta(now: Date): Date` (+3 meses naturales en `Europe/Madrid`, ajustando fin de mes).
    - `estaPausada(pausadaHasta: Date | null, now: Date): boolean`
    - `calcularDesbloqueoPausa(ultimoCambioPausa: Date | null, now: Date): { bloqueado: boolean; disponibleEn: Date | null }`
    - `calcularCambiosRestantes(cambiosPlan: number, anioCambios: number | null, now: Date): number`
    - `resolverPlanesEfectivos(cliente, now)` (aplica promoción perezosa si `planSiguienteDesde <= now`).
    - `formatearFechaMadrid(fecha: Date, conHora?: boolean): string`
  - Función de servidor `obtenerEstadoSuscripcion(db, userId, now)` reutilizable por la página Server Component y por `GET /api/club/suscripcion`.
- **Verificación**: `npx tsc --noEmit`.

### Commit 3 — `api: endpoints GET suscripción, pausar y reactivar`
- **Archivos**:
  - `app/api/club/suscripcion/route.ts` (`GET`)
  - `app/api/club/suscripcion/pausar/route.ts` (`POST`)
  - `app/api/club/suscripcion/reactivar/route.ts` (`POST`)
- **Qué hacer**:
  - Validar sesión con `getSession()` → `401` si no existe.
  - `GET`: devolver estado (`Activa`/`Pausada`), `pausadaHasta`, `bloqueoPausaHasta`, `planActual`, `planPendiente` (`id`, `nombre`, `desde`), `cambiosRealizados`, `cambiosRestantes`, `planesDisponibles` (o `404` si no hay fila en `clientes`).
  - `POST /pausar` y `POST /reactivar`: usar los `UPDATE` atómicos descritos en la sección 2 y devolver `404`, `409` o `429` según corresponda (con mensaje claro en JSON y, en `429`, `disponibleEn`).
- **Verificación**: `npx tsc --noEmit` y prueba rápida contra `npm run dev` / `npm run preview`.

### Commit 4 — `api: endpoint de cambio de plan con límite anual atómico`
- **Archivos**: `app/api/club/suscripcion/plan/route.ts` (`POST`).
- **Qué hacer**:
  - Validar sesión (`401`).
  - Parsear JSON de forma segura y validar que `planId` sea un entero positivo y exista en `planes` (`400` si no es válido o no existe).
  - Consultar cliente por `session.user.id` (`404` si no existe).
  - Si está pausada, devolver `409`.
  - Aplicar los 4 casos descritos en la sección 2 (no-op, cancelar pendiente sin gastar ni devolver cambios, o cambio real con `UPDATE` atómico).
  - Devolver estado actualizado en `200`, o `409`/`429` si el `UPDATE` atómico no actualiza filas tras re-comprobar en `SELECT`.
- **Verificación**: `npx tsc --noEmit` y pruebas de los 4 casos + concurrencia.

### Commit 5 — `ui: ampliar /club/suscripcion con estado, plan pendiente y cambios restantes`
- **Archivos**: [`app/club/suscripcion/page.tsx`](../app/club/suscripcion/page.tsx).
- **Qué hacer**:
  - Reutilizar `obtenerEstadoSuscripcion(db, session.user.id, new Date())`.
  - Mantener redirección a `/login` si no hay sesión y mensaje si no hay suscripción.
  - Mostrar:
    - Estado (`Activa` / `Pausada`) con indicador visual claro.
    - Si está pausada: fecha de reactivación automática en `Europe/Madrid`.
    - Plan actual (nombre, descripción, precio, gramos) y fecha de alta.
    - Si hay plan pendiente: nombre del nuevo plan y fecha de entrada en vigor en `Europe/Madrid`.
    - Cambios anuales restantes (`X de 6`).
- **Verificación**: abrir `/club/suscripcion` en local y comprobar renderizado.

### Commit 6 — `ui: controles de pausa/reactivación y cambio de plan`
- **Archivos**: `app/club/suscripcion/controles-suscripcion.tsx` (Client Component), integración en [`app/club/suscripcion/page.tsx`](../app/club/suscripcion/page.tsx).
- **Qué hacer**:
  - Botón `Pausar suscripción` (cuando está `Activa`) que abre un diálogo de confirmación explicando que se detendrán los envíos (y que permite cancelar sin llamar a la API).
  - Botón `Reactivar suscripción` (cuando está `Pausada`).
  - Deshabilitar el botón de pausa/reactivación durante las 48 h posteriores al último cambio, mostrando la fecha y hora exacta (`Europe/Madrid`) en que se podrá volver a usar.
  - Selector de planes (`Descubrimiento` y `Cafetero serio`, leídos desde BD):
    - Deshabilitado cuando la suscripción está `Pausada` (con texto explicativo).
    - Deshabilitado cuando no quedan cambios anuales, salvo si permite volver al plan actual para cancelar un pendiente.
    - Si hay un plan pendiente y el socio elige el plan actual, mostrar aviso claro de que cancela el cambio pendiente sin gastar ni devolver cambios.
  - Mostrar errores reales devueltos por el backend y refrescar la vista con `router.refresh()` tras cada operación exitosa.
- **Verificación**: recorrer el flujo completo en navegador (pausar con confirmación, cancelar diálogo, esperar/simular 48 h, reactivar, cambiar plan, cancelar pendiente).

### Commit 7 — `test: pruebas unitarias de fechas/reglas y script de verificación de API`
- **Archivos**: `lib/suscripcion.test.ts` (o `tests/suscripcion.test.ts` usando `node:test` o `tsx --test` sin añadir dependencias innecesarias).
- **Qué hacer**:
  - Cubrir casos límite de `Europe/Madrid`:
    - `25/MM 23:59:59` → día 1 de `MM+1`.
    - `26/MM 00:00:00` → día 1 de `MM+2` (incluyendo diciembre → febrero del año siguiente).
    - Cambio de año en UTC vs Madrid (`2026-12-31T23:30:00Z` → año `2027`).
    - Suma de 3 meses en fin de mes (30 nov → 28 feb / 29 feb en bisiesto) y cambio de horario DST.
    - Ventana de 48 h exacta (47 h 59 m 59 s bloqueado; 48 h 00 m 00 s permitido).
    - Reinicio del contador anual a 6 en año nuevo.
    - Promoción perezosa de `plan_siguiente_id` cuando `plan_siguiente_desde <= now`.
  - Documentar o añadir script pequeño para lanzar las 2 peticiones concurrentes con `cambios_plan = 5`.
- **Verificación**: ejecutar los tests y comprobar que pasan todos.

### Commit 8 — `chore: verificación de lint, tipos y build de Cloudflare`
- Ejecutar `npm run lint`, `npx tsc --noEmit`, `npm run build` y `npx opennextjs-cloudflare build` (solo commitear si hubo algún ajuste menor).

---

## 4. Cómo aplicar la migración

### A. Generar la migración (Commit 1)
```powershell
npx drizzle-kit generate
```
Revisar el archivo `drizzle/0001_*.sql` generado antes de commitear. Debe añadir únicamente las 6 columnas en `clientes` (`ALTER TABLE`).

### B. En local (D1 local con Wrangler)
1. Comprobar migraciones pendientes:
   ```powershell
   npx wrangler d1 migrations list tueste-norte-db --local
   ```
2. Aplicar la migración:
   ```powershell
   npx wrangler d1 migrations apply tueste-norte-db --local
   ```
3. Verificar columnas y que los datos existentes siguen intactos:
   ```powershell
   npx wrangler d1 execute tueste-norte-db --local --command "PRAGMA table_info(clientes);"
   npx wrangler d1 execute tueste-norte-db --local --command "SELECT COUNT(*) AS clientes FROM clientes; SELECT COUNT(*) AS pedidos FROM pedidos;"
   ```
4. Probar el entorno local (con Worker o `next dev`):
   - `npm run dev` (usa `initOpenNextCloudflareForDev()` contra D1 local).
   - `npm run preview` (construye y levanta el Worker con OpenNext contra D1 local).

### C. En producción (Cloudflare D1 remoto)
1. Comprobar estado actual de migraciones en remoto:
   ```powershell
   npx wrangler d1 migrations list tueste-norte-db --remote
   ```
   Confirmar que `0000_acoustic_redwing.sql` ya figura como aplicada y que solo `0001_*.sql` está pendiente.
2. Exportar backup previo de la base de datos:
   ```powershell
   npx wrangler d1 export tueste-norte-db --remote --output backup-antes-pausa.sql
   ```
   (No subir este archivo `.sql` a git.)
3. Aplicar la migración **antes** de desplegar el nuevo Worker. Al ser columnas nulables o con `DEFAULT 0`, la versión anterior del Worker sigue funcionando durante la transición:
   ```powershell
   npx wrangler d1 migrations apply tueste-norte-db --remote
   ```
4. Verificar esquema y recuento de filas:
   ```powershell
   npx wrangler d1 execute tueste-norte-db --remote --command "PRAGMA table_info(clientes);"
   npx wrangler d1 execute tueste-norte-db --remote --command "SELECT COUNT(*) AS clientes FROM clientes; SELECT COUNT(*) AS pedidos FROM pedidos;"
   ```
5. Desplegar el nuevo Worker:
   ```powershell
   npm run deploy
   ```
6. Comprobar en la URL pública que `/club/suscripcion` carga y que el socio ve su estado y cambios restantes.

---

## 5. Cómo probar cada criterio de aceptación

En los comandos de prueba contra D1 local se usa `npx wrangler d1 execute tueste-norte-db --local --command "..."` y la cookie de sesión obtenida tras iniciar sesión en el navegador (o via Better Auth).

| Criterio de aceptación | Procedimiento de prueba | Resultado esperado |
|---|---|---|
| El socio ve su plan, su estado y los cambios que le quedan. | Iniciar sesión con un socio que tenga fila en `clientes` y abrir `/club/suscripcion`. | Muestra el plan (`Descubrimiento` o `Cafetero serio`), estado `Activa` y `6 de 6` (o `6 - cambios_plan`). |
| Al confirmar la pausa, pasa a `Pausada` y ve la fecha de reactivación. | Pulsar `Pausar suscripción`. Primero pulsar cancelar en el diálogo y comprobar que no cambia. Volver a pulsar y confirmar. | Se muestra aviso de que se detienen los envíos; al confirmar pasa a `Pausada` y se muestra `pausada_hasta` (+3 meses en `Europe/Madrid`). |
| Pasadas las 48 horas, puede reactivar y vuelve a `Activa`. | Estando pausada, retrasar `ultimo_cambio_pausa`: `UPDATE clientes SET ultimo_cambio_pausa = unixepoch('now') - 49*3600 WHERE email = '...'`. Recargar y pulsar `Reactivar suscripción`. | Pasa a `Activa` y `pausada_hasta` queda `NULL`. |
| Cumplidos 3 meses, figura como `Activa` sin hacer nada. | Estando pausada, ejecutar `UPDATE clientes SET pausada_hasta = unixepoch('now') - 60 WHERE email = '...'`. Recargar `/club/suscripcion` y consultar `GET /api/club/suscripcion`. | Figura como `Activa` sin pulsar ningún botón ni ejecutar ningún proceso. |
| Antes de 48 horas, el botón está deshabilitado y el backend responde 429. | Recién pausada (o recién reactivada), inspeccionar el botón en UI y enviar `POST /api/club/suscripcion/reactivar` (o `/pausar`) con la cookie de sesión. | Botón `disabled` indicando cuándo se podrá usar; backend responde HTTP `429`. |
| El séptimo cambio de plan del año se rechaza con 429. | Con `cambios_plan = 6` y `anio_cambios` = año actual en Madrid (o tras 6 cambios alternando planes), enviar `POST /api/club/suscripcion/plan` hacia el otro plan. | HTTP `429` y `cambios_plan` permanece en `6`. |
| Con 5 cambios hechos, dos peticiones simultáneas no llegan a 7. | Ejecutar `UPDATE clientes SET cambios_plan = 5, anio_cambios = <anioMadrid>, pausada_hasta = NULL WHERE email = '...'`. Lanzar **en paralelo** dos `POST /api/club/suscripcion/plan` (p. ej. con `Promise.all` en Node usando `fetch` y la cookie de sesión). | Una petición responde `200`, la otra `429`, y en BD `cambios_plan` es exactamente `6`. |
| En un año nuevo (hora de España), vuelve a tener 6 cambios. | Ejecutar `UPDATE clientes SET cambios_plan = 6, anio_cambios = <anioMadrid - 1> WHERE email = '...'`. Abrir `/club/suscripcion` y hacer un cambio de plan. Validar `2026-12-31T23:30:00Z` en tests unitarios. | UI muestra `6 de 6`; el cambio responde `200` dejando `cambios_plan = 1` y `anio_cambios = <anioMadrid>`. |
| Cambiar de plan estando pausada responde 409. | Con `pausada_hasta > now`, comprobar que el selector está deshabilitado y enviar `POST /api/club/suscripcion/plan` hacia el otro plan. | HTTP `409`. Probar también `409` al pausar estando ya pausada y al reactivar estando activa (con espera de 48 h cumplida). |
| Un plan inexistente responde 400. | Enviar `POST /api/club/suscripcion/plan` con `{ "planId": 9999 }`, `{ "planId": "abc" }` y `{}`. | HTTP `400` en los tres casos. |
| Sin sesión responde 401. | Sin cookie de sesión, llamar a `GET /api/club/suscripcion`, `POST .../pausar`, `POST .../reactivar` y `POST .../plan`. Visitar `/club/suscripcion` en el navegador. | Todos los endpoints responden HTTP `401`; la página redirige a `/login`. |
| Un socio no puede modificar la suscripción de otro. | Con sesión del socio A, enviar `POST .../pausar` y `POST .../plan` pasando `userId`, `clienteId` y `email` del socio B en body y query string. | Solo cambia la suscripción de A; la fila de B permanece idéntica. |
| La pausa conserva el historial de pedidos y los datos del socio. | Antes y después de pausar, reactivar y cambiar de plan, consultar `SELECT * FROM pedidos WHERE cliente_id = <id>` y `nombre, email, user_id, plan_id, fecha_alta` de `clientes`. | Los pedidos existentes y los datos base del socio no cambian. |

### Pruebas adicionales de reglas de la spec
- **Cancelar plan pendiente**: con plan actual `Descubrimiento`, plan pendiente `Cafetero serio` y `cambios_plan = 1`, elegir `Descubrimiento` → `plan_siguiente_id` y `plan_siguiente_desde` pasan a `NULL`, y `cambios_plan` sigue en `1` (ni suma ni devuelve).
- **Elegir plan ya activo o ya pendiente**: con `Descubrimiento` activo sin pendiente elegir `Descubrimiento`, o con `Cafetero serio` pendiente elegir `Cafetero serio` → HTTP `200`, sin cambios en BD ni en `cambios_plan`.
- **Fecha de corte (día 25, `Europe/Madrid`)**: en tests unitarios, `25/MM 23:59:59 Europe/Madrid` → día 1 de `MM+1`; `26/MM 00:00:00 Europe/Madrid` → día 1 de `MM+2`.
- **Sin suscripción (404)**: con usuario autenticado en Better Auth cuya fila en `clientes` no exista, los 4 endpoints responden HTTP `404`.

---

## 6. Fuera de alcance
- Cobros, pagos y reembolsos.
- Baja definitiva de la suscripción.
