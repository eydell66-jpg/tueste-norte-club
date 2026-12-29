import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { clientes, pedidos } from "@/db/schema";
import { getSession } from "@/lib/session";

export default async function PedidosPage() {
  
  const session = await getSession();
  if (!session) redirect("/login");

  const db = await getDb();

  const [cliente] = await db
    .select()
    .from(clientes)
    .where(eq(clientes.userId, session.user.id))
    .limit(1);

  if (!cliente) {
    return <p className="p-6">Tu cuenta aún no tiene ficha de cliente.</p>;
  }

  const misPedidos = await db
    .select()
    .from(pedidos)
    .where(eq(pedidos.clienteId, cliente.id));

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <h1 className="text-2xl font-bold text-amber-900">Mis pedidos</h1>
      {misPedidos.length === 0 ? (
        <p className="mt-4 text-stone-600">Todavía no tienes pedidos.</p>
      ) : (
        <ul className="mt-6 flex flex-col gap-3">
          {misPedidos.map((p) => (
            <li
              key={p.id}
              className="rounded-xl border border-stone-200 bg-white p-4"
            >
              <p className="font-semibold">{p.cafe}</p>
              <p className="text-sm text-stone-600">
                {p.mes} · {p.estado}
              </p>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}