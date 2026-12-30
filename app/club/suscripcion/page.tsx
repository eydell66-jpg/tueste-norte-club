import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { getSession } from "@/lib/session";
import { obtenerEstadoSuscripcion } from "@/lib/suscripcion-db";
import { PanelSuscripcion } from "./panel-suscripcion";

export default async function SuscripcionPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const db = await getDb();
  const estado = await obtenerEstadoSuscripcion(db, session.user.id);

  if (!estado) {
    return (
      <main className="mx-auto max-w-6xl px-6 py-12">
        <p>Tu cuenta aún no tiene una suscripción.</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="mb-6 text-3xl font-bold">Mi suscripción</h1>
      <PanelSuscripcion estadoInicial={estado} />
    </main>
  );
}