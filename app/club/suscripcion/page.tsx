import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { clientes, planes } from "@/db/schema";
import { getSession } from "@/lib/session";

export default async function SuscripcionPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const db = await getDb();

  // El filtro sale de la sesión, nunca de la URL
  const [fila] = await db
    .select({
      nombre: clientes.nombre,
      fechaAlta: clientes.fechaAlta,
      plan: planes.nombre,
      descripcion: planes.descripcion,
      precio: planes.precioMensual,
      gramos: planes.gramosMes,
    })
    .from(clientes)
    .innerJoin(planes, eq(clientes.planId, planes.id))
    .where(eq(clientes.userId, session.user.id))
    .limit(1);

  if (!fila) {
    return (
      <main className="mx-auto max-w-6xl px-6 py-12">
        <p>Tu cuenta aún no tiene una suscripción.</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="mb-6 text-3xl font-bold">Mi suscripción</h1>

      <article className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-bold text-amber-900">{fila.plan}</h2>
        <p className="mt-1 text-stone-600">{fila.descripcion}</p>

        <p className="mt-4">
          <span className="font-semibold">{fila.precio.toFixed(2)} €</span> al mes
          · {fila.gramos} g de café
        </p>
        <p className="mt-2 text-sm text-stone-600">
          Socia desde {fila.fechaAlta.toLocaleDateString("es-ES")}
        </p>
      </article>
    </main>
  );
}