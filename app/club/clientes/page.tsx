import { getDb } from '@/db';
import { planes, clientes } from '@/db/schema';
import { registrarCliente } from './actions';
import { BotonEnviar } from './Boton-Enviar';



export default async function PaginaClientes() {
  const db = await getDb(); 
  const listaPlanes = await db.select().from(planes);
   const listaClientes = await db.select().from(clientes);
   

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="mb-4 text-3xl font-bold">
        Registrar nuevo cliente
      </h1>

      <p className="mb-8 text-stone-600">
        Completa el formulario para inscribirte en el club.
      </p>

      <form action={registrarCliente} className="grid gap-5">
        <div>
          <label htmlFor="nombre" className="mb-2 block font-semibold">
            Nombre
          </label>
          <input
            id="nombre"
            name="nombre"
            type="text"
            required
            className="w-full rounded-lg border border-stone-300 p-3"
          />
        </div>

        <div>
          <label htmlFor="email" className="mb-2 block font-semibold">
            Correo electrónico
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            className="w-full rounded-lg border border-stone-300 p-3"
          />
        </div>

        <div>
          <label htmlFor="planId" className="mb-2 block font-semibold">
            Plan
          </label>
          <select
            id="planId"
            name="planId"
            required
            className="w-full rounded-lg border border-stone-300 p-3"
          >
            {listaPlanes.map((plan) => (
              <option key={plan.id} value={plan.id}>
                {plan.nombre} — {plan.precioMensual} €/mes
              </option>
            ))}
          </select>
        </div>

        <BotonEnviar />
      </form>
      <section className="mt-12">
  <h2 className="mb-6 text-2xl font-bold">
    Clientes registrados
  </h2>

  <div className="grid gap-4">
    {listaClientes.map((cliente) => (
      <article
        key={cliente.id}
        className="rounded-xl border border-stone-200 bg-white p-5"
      >
        <h3 className="font-bold">{cliente.nombre}</h3>
        <p className="text-stone-600">{cliente.email}</p>
        <p className="text-sm text-stone-500">
          Plan: {listaPlanes.find((plan) => plan.id === cliente.planId)?.nombre}
        </p>
      </article>
    ))}
  </div>
</section>
    </main>
  );
}