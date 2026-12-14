import { db } from '@/db';

export default async function PaginaPedidos() {
  const listaPedidos = await db.query.pedidos.findMany({
    with: {
      cliente: true,
    },
  });

  if (listaPedidos.length === 0) {
    return (
      <main className="mx-auto max-w-6xl px-6 py-12">
        <h1 className="mb-4 text-3xl font-bold">
          Pedidos del club
        </h1>
        <p>Todavía no hay pedidos este mes.</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-6 py-12">
      <h1 className="mb-8 text-3xl font-bold">
        Pedidos del club
      </h1>

      <div className="grid gap-4">
        {listaPedidos.map((pedido) => (
          <article
            key={pedido.id}
            className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm"
          >
            <h2 className="text-xl font-bold">
              {pedido.cliente.nombre}
            </h2>

            <p className="mt-2 text-stone-600">
              Café: {pedido.cafe}
            </p>

            <p className="text-stone-600">
              Mes: {pedido.mes}
            </p>

            <p className="mt-2 font-semibold text-amber-900">
              Estado: {pedido.estado}
            </p>
          </article>
        ))}
      </div>
    </main>
  );
}
