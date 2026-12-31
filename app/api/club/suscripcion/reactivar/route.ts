import { and, eq, gt, isNotNull, isNull, lte, or } from "drizzle-orm";
import { getDb } from "@/db";
import { clientes } from "@/db/schema";
import { getSession } from "@/lib/session";
import {
  ESPERA_PAUSA_SEGUNDOS,
  aSegundosUnix,
  calcularDesbloqueoPausa,
  estaPausada,
} from "@/lib/suscripcion";
import { obtenerEstadoSuscripcion } from "@/lib/suscripcion-db";

export async function POST() {
  const session = await getSession();
  if (!session) {
    return Response.json(
      { error: "Debes iniciar sesión para reactivar tu suscripción." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  const db = await getDb();
  const ahoraSegundos = aSegundosUnix(new Date());
  const ahora = new Date(ahoraSegundos * 1000);
  const limite48h = new Date((ahoraSegundos - ESPERA_PAUSA_SEGUNDOS) * 1000);

  const actualizados = await db
    .update(clientes)
    .set({
      pausadaHasta: null,
      ultimoCambioPausa: ahora,
    })
    .where(
      and(
        eq(clientes.userId, session.user.id),
        isNotNull(clientes.pausadaHasta),
        gt(clientes.pausadaHasta, ahora),
        or(
          isNull(clientes.ultimoCambioPausa),
          lte(clientes.ultimoCambioPausa, limite48h),
        ),
      ),
    )
    .returning({ id: clientes.id });

  if (actualizados.length === 0) {
    const [actual] = await db
      .select({
        pausadaHasta: clientes.pausadaHasta,
        ultimoCambioPausa: clientes.ultimoCambioPausa,
      })
      .from(clientes)
      .where(eq(clientes.userId, session.user.id))
      .limit(1);

    if (!actual) {
      return Response.json(
        { error: "Tu cuenta aún no tiene una suscripción." },
        { status: 404, headers: { "Cache-Control": "no-store" } },
      );
    }

    if (!estaPausada(actual.pausadaHasta, ahora)) {
      return Response.json(
        { error: "Tu suscripción ya está activa." },
        { status: 409, headers: { "Cache-Control": "no-store" } },
      );
    }

    const { disponibleEn } = calcularDesbloqueoPausa(
      actual.ultimoCambioPausa,
      ahora,
    );

    return Response.json(
      {
        error:
          "Debes esperar 48 horas desde el último cambio de pausa o reactivación.",
        disponibleEn: disponibleEn ? disponibleEn.toISOString() : null,
      },
      { status: 429, headers: { "Cache-Control": "no-store" } },
    );
  }

  const estado = await obtenerEstadoSuscripcion(db, session.user.id, ahora);
  return Response.json(estado, {
    headers: { "Cache-Control": "no-store" },
  });
}
