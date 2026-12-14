import { db } from '@/db';
import { clientes } from '@/db/schema';
import { eq } from 'drizzle-orm';

export default async function PaginaPruebas() {
  const cliente = await db.query.clientes.findFirst({
    where: eq(clientes.id, 1),
    with: {
      plan: true,
      pedidos: true,
    },
  });

  if (!cliente) {
    return <p>No se ha encontrado el cliente.</p>;
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="mb-6 text-3xl font-bold">
        Consulta relacional
      </h1>

      <h2 className="text-xl font-bold">{cliente.nombre}</h2>
      <p>Email: {cliente.email}</p>

      <h3 className="mt-6 font-bold">Plan contratado</h3>
      <p>{cliente.plan.nombre}</p>

      <h3 className="mt-6 font-bold">Pedidos</h3>

      {cliente.pedidos.map((pedido) => (
        <p key={pedido.id}>
          {pedido.cafe} — {pedido.mes} — {pedido.estado}
        </p>
      ))}
    </main>
  );
}