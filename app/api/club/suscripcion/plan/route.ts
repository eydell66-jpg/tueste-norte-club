import { and, eq, gt, isNotNull, isNull, lte, or, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { clientes, planes } from "@/db/schema";
import { getSession } from "@/lib/session";
import {
  MAX_CAMBIOS_ANIO,
  aSegundosUnix,
  calcularCambiosRealizados,
  calcularFechaEfectivaPlan,
  estaPausada,
  getAnioMadrid,
  resolverPlanesEfectivos,
} from "@/lib/suscripcion";
import { obtenerEstadoSuscripcion } from "@/lib/suscripcion-db";

const NO_STORE = { "Cache-Control": "no-store" };

function parsearPlanId(body: unknown): number | null {
  if (!body || typeof body !== "object" || !("planId" in body)) {
    return null;
  }

  const raw = (body as { planId: unknown }).planId;
  if (typeof raw !== "number" || !Number.isInteger(raw) || raw <= 0) {
    return null;
  }

  return raw;
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return Response.json(
      { error: "Debes iniciar sesión para cambiar de plan." },
      { status: 401, headers: NO_STORE },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "El cuerpo de la petición debe ser JSON válido." },
      { status: 400, headers: NO_STORE },
    );
  }

  const planId = parsearPlanId(body);
  if (planId === null) {
    return Response.json(
      { error: "El plan indicado no es válido." },
      { status: 400, headers: NO_STORE },
    );
  }

  const db = await getDb();

  const [planDestino] = await db
    .select({ id: planes.id })
    .from(planes)
    .where(eq(planes.id, planId))
    .limit(1);

  if (!planDestino) {
    return Response.json(
      { error: "El plan indicado no existe." },
      { status: 400, headers: NO_STORE },
    );
  }

  const ahoraSegundos = aSegundosUnix(new Date());
  const ahora = new Date(ahoraSegundos * 1000);
  const anioMadrid = getAnioMadrid(ahora);

  const [actual] = await db
    .select({
      planId: clientes.planId,
      pausadaHasta: clientes.pausadaHasta,
      planSiguienteId: clientes.planSiguienteId,
      planSiguienteDesde: clientes.planSiguienteDesde,
      cambiosPlan: clientes.cambiosPlan,
      anioCambios: clientes.anioCambios,
    })
    .from(clientes)
    .where(eq(clientes.userId, session.user.id))
    .limit(1);

  if (!actual) {
    return Response.json(
      { error: "Tu cuenta aún no tiene una suscripción." },
      { status: 404, headers: NO_STORE },
    );
  }

  if (estaPausada(actual.pausadaHasta, ahora)) {
    return Response.json(
      { error: "No puedes cambiar de plan con la suscripción pausada." },
      { status: 409, headers: NO_STORE },
    );
  }

  const { planActualId, planPendienteId } = resolverPlanesEfectivos(
    actual,
    ahora,
  );

  // Caso 1: sin plan pendiente y elige el actual -> no-op
  if (planPendienteId === null && planId === planActualId) {
    const estado = await obtenerEstadoSuscripcion(db, session.user.id, ahora);
    return Response.json(estado, { headers: NO_STORE });
  }

  // Caso 2: con plan pendiente y elige ese mismo -> no-op
  if (planPendienteId !== null && planId === planPendienteId) {
    const estado = await obtenerEstadoSuscripcion(db, session.user.id, ahora);
    return Response.json(estado, { headers: NO_STORE });
  }

  // Caso 3: con plan pendiente y elige el actual -> cancela el pendiente sin gastar ni devolver cambios
  if (planPendienteId !== null && planId === planActualId) {
    const cancelados = await db
      .update(clientes)
      .set({
        planSiguienteId: null,
        planSiguienteDesde: null,
      })
      .where(
        and(
          eq(clientes.userId, session.user.id),
          or(isNull(clientes.pausadaHasta), lte(clientes.pausadaHasta, ahora)),
          eq(clientes.planId, planId),
          isNotNull(clientes.planSiguienteId),
          gt(clientes.planSiguienteDesde, ahora),
        ),
      )
      .returning({ id: clientes.id });

    if (cancelados.length === 0) {
      const [relectura] = await db
        .select({
          planId: clientes.planId,
          pausadaHasta: clientes.pausadaHasta,
          planSiguienteId: clientes.planSiguienteId,
          planSiguienteDesde: clientes.planSiguienteDesde,
        })
        .from(clientes)
        .where(eq(clientes.userId, session.user.id))
        .limit(1);

      if (!relectura) {
        return Response.json(
          { error: "Tu cuenta aún no tiene una suscripción." },
          { status: 404, headers: NO_STORE },
        );
      }

      if (estaPausada(relectura.pausadaHasta, ahora)) {
        return Response.json(
          { error: "No puedes cambiar de plan con la suscripción pausada." },
          { status: 409, headers: NO_STORE },
        );
      }

      const efectivo = resolverPlanesEfectivos(relectura, ahora);
      if (efectivo.planPendienteId === null && efectivo.planActualId === planId) {
        const estado = await obtenerEstadoSuscripcion(db, session.user.id, ahora);
        return Response.json(estado, { headers: NO_STORE });
      }

      return Response.json(
        { error: "El estado de la suscripción cambió. Vuelve a intentarlo." },
        { status: 409, headers: NO_STORE },
      );
    }

    const estado = await obtenerEstadoSuscripcion(db, session.user.id, ahora);
    return Response.json(estado, { headers: NO_STORE });
  }

  // Caso 4: cambio real a otro plan (comprueba pausa, límite anual y no-duplicado en el mismo UPDATE)
  const fechaEfectiva = calcularFechaEfectivaPlan(ahora);
  const fechaEfectivaSegundos = aSegundosUnix(fechaEfectiva);

  const actualizados = await db
    .update(clientes)
    .set({
      planId: sql`CASE WHEN ${clientes.planSiguienteId} IS NOT NULL AND ${clientes.planSiguienteDesde} <= ${ahoraSegundos} THEN ${clientes.planSiguienteId} ELSE ${clientes.planId} END`,
      planSiguienteId: planId,
      planSiguienteDesde: new Date(fechaEfectivaSegundos * 1000),
      cambiosPlan: sql`CASE WHEN ${clientes.anioCambios} = ${anioMadrid} THEN ${clientes.cambiosPlan} + 1 ELSE 1 END`,
      anioCambios: anioMadrid,
    })
    .where(
      and(
        eq(clientes.userId, session.user.id),
        or(isNull(clientes.pausadaHasta), lte(clientes.pausadaHasta, ahora)),
        or(
          isNull(clientes.anioCambios),
          sql`${clientes.anioCambios} <> ${anioMadrid}`,
          sql`${clientes.cambiosPlan} < ${MAX_CAMBIOS_ANIO}`,
        ),
        sql`NOT (${clientes.planSiguienteId} IS NOT NULL AND ${clientes.planSiguienteDesde} > ${ahoraSegundos} AND ${clientes.planSiguienteId} = ${planId})`,
        sql`NOT ((${clientes.planSiguienteId} IS NULL OR ${clientes.planSiguienteDesde} <= ${ahoraSegundos}) AND (CASE WHEN ${clientes.planSiguienteId} IS NOT NULL AND ${clientes.planSiguienteDesde} <= ${ahoraSegundos} THEN ${clientes.planSiguienteId} ELSE ${clientes.planId} END) = ${planId})`,
      ),
    )
    .returning({ id: clientes.id });

  if (actualizados.length === 0) {
    const [relectura] = await db
      .select({
        planId: clientes.planId,
        pausadaHasta: clientes.pausadaHasta,
        planSiguienteId: clientes.planSiguienteId,
        planSiguienteDesde: clientes.planSiguienteDesde,
        cambiosPlan: clientes.cambiosPlan,
        anioCambios: clientes.anioCambios,
      })
      .from(clientes)
      .where(eq(clientes.userId, session.user.id))
      .limit(1);

    if (!relectura) {
      return Response.json(
        { error: "Tu cuenta aún no tiene una suscripción." },
        { status: 404, headers: NO_STORE },
      );
    }

    if (estaPausada(relectura.pausadaHasta, ahora)) {
      return Response.json(
        { error: "No puedes cambiar de plan con la suscripción pausada." },
        { status: 409, headers: NO_STORE },
      );
    }
      const efectivo = resolverPlanesEfectivos(relectura, ahora);
    if (
      efectivo.planPendienteId === planId ||
      (efectivo.planPendienteId === null && efectivo.planActualId === planId)
    ) {
      const estado = await obtenerEstadoSuscripcion(db, session.user.id, ahora);
      return Response.json(estado, { headers: NO_STORE });
    }
      const realizados = calcularCambiosRealizados(
      relectura.cambiosPlan,
      relectura.anioCambios,
      ahora,
    );
    if (realizados >= MAX_CAMBIOS_ANIO) {
      return Response.json(
        {
          error: `Has alcanzado el límite de ${MAX_CAMBIOS_ANIO} cambios de plan este año.`,
        },
        { status: 429, headers: NO_STORE },
      );
    }
    return Response.json(
      { error: "El estado de la suscripción cambió. Vuelve a intentarlo." },
      { status: 409, headers: NO_STORE },
    );
  }

  const estado = await obtenerEstadoSuscripcion(db, session.user.id, ahora);
  return Response.json(estado, { headers: NO_STORE });
}
