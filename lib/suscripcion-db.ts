import { asc, eq } from "drizzle-orm";
import type { getDb } from "@/db";
import { clientes, planes } from "@/db/schema";
import {
  MAX_CAMBIOS_ANIO,
  calcularCambiosRealizados,
  calcularCambiosRestantes,
  calcularDesbloqueoPausa,
  estaPausada,
  getAnioMadrid,
  resolverPlanesEfectivos,
  type EstadoSuscripcion,
  type PlanResumen,
} from "@/lib/suscripcion";

type DbClient = Awaited<ReturnType<typeof getDb>>;

export async function obtenerEstadoSuscripcion(
  db: DbClient,
  userId: string,
  now: Date = new Date(),
): Promise<EstadoSuscripcion | null> {
  const [cliente] = await db
    .select({
      nombre: clientes.nombre,
      fechaAlta: clientes.fechaAlta,
      planId: clientes.planId,
      pausadaHasta: clientes.pausadaHasta,
      ultimoCambioPausa: clientes.ultimoCambioPausa,
      planSiguienteId: clientes.planSiguienteId,
      planSiguienteDesde: clientes.planSiguienteDesde,
      cambiosPlan: clientes.cambiosPlan,
      anioCambios: clientes.anioCambios,
    })
    .from(clientes)
    .where(eq(clientes.userId, userId))
    .limit(1);

  if (!cliente) return null;

  const planesDisponibles: PlanResumen[] = await db
    .select({
      id: planes.id,
      nombre: planes.nombre,
      descripcion: planes.descripcion,
      precioMensual: planes.precioMensual,
      gramosMes: planes.gramosMes,
    })
    .from(planes)
    .orderBy(asc(planes.id));

  const mapaPlanes = new Map(planesDisponibles.map((p) => [p.id, p]));
  const { planActualId, planPendienteId, planPendienteDesde } =
    resolverPlanesEfectivos(cliente, now);

  const planActual = mapaPlanes.get(planActualId);
  if (!planActual) {
    throw new Error(`No se encontró el plan con id ${planActualId}`);
  }

  const planPendienteBase =
    planPendienteId !== null ? mapaPlanes.get(planPendienteId) ?? null : null;

  const pausada = estaPausada(cliente.pausadaHasta, now);
  const { disponibleEn } = calcularDesbloqueoPausa(cliente.ultimoCambioPausa, now);
  const cambiosRealizados = calcularCambiosRealizados(
    cliente.cambiosPlan,
    cliente.anioCambios,
    now,
  );
  const cambiosRestantes = calcularCambiosRestantes(
    cliente.cambiosPlan,
    cliente.anioCambios,
    now,
  );

  return {
    nombre: cliente.nombre,
    fechaAlta: cliente.fechaAlta.toISOString(),
    estado: pausada ? "Pausada" : "Activa",
    pausada,
    pausadaHasta: pausada && cliente.pausadaHasta ? cliente.pausadaHasta.toISOString() : null,
    bloqueoPausaHasta: disponibleEn ? disponibleEn.toISOString() : null,
    planActual,
    planPendiente:
      planPendienteBase && planPendienteDesde
        ? { ...planPendienteBase, desde: planPendienteDesde.toISOString() }
        : null,
    cambiosRealizados,
    cambiosRestantes,
    maxCambiosAnio: MAX_CAMBIOS_ANIO,
    anioCambios: getAnioMadrid(now),
    planesDisponibles,
  };
}
