import { getDb } from "@/db";
import { getSession } from "@/lib/session";
import { obtenerEstadoSuscripcion } from "@/lib/suscripcion-db";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return Response.json(
      { error: "Debes iniciar sesión para ver tu suscripción." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  const db = await getDb();
  const estado = await obtenerEstadoSuscripcion(db, session.user.id, new Date());

  if (!estado) {
    return Response.json(
      { error: "Tu cuenta aún no tiene una suscripción." },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }

  return Response.json(estado, {
    headers: { "Cache-Control": "no-store" },
  });
}
