import Link from "next/link";
import SelectorBolsas from "@/components/SelectorBolsas";
import { getDb } from "@/db";
import { getSession } from "@/lib/session";
import { obtenerEstadoSuscripcion } from "@/lib/suscripcion-db";

export default async function Inicio() {
  const session = await getSession();
  const suscripcion = session
    ? await obtenerEstadoSuscripcion(await getDb(), session.user.id)
    : null;

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-6 py-12">

      <section className="mb-10">
        

        <h1 className="mb-4 text-4xl font-bold text-amber-900">
          ¡Bienvenido a Tueste Norte Club!
        </h1>

        <p className="text-stone-600">
          Tu próximo café favorito está a punto de llegar.
        </p>
      </section>

      <section className="mb-10">
        <h2 className="mb-5 text-2xl font-bold text-stone-900">
          Resumen de tu suscripción
        </h2>

        <div className="grid gap-6 md:grid-cols-3">

          {suscripcion ? (
            <article className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
              <p className="mb-2 text-sm text-stone-500">
                Tu plan
              </p>
              <h3 className="text-xl font-bold text-amber-900">
                {suscripcion.planActual.nombre}
              </h3>
              <p className="mt-2 text-sm text-stone-600">
                Café seleccionado cada mes.
              </p>
            </article>
          ) : null}

          <article className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
            <p className="mb-2 text-sm text-stone-500">
              Bolsas mensuales
            </p>
            <h3 className="text-xl font-bold text-amber-900">
              1 bolsa
            </h3>
            <SelectorBolsas />
          </article>

          <article className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
            <p className="mb-2 text-sm text-stone-500">
              Próxima entrega
            </p>
            <h3 className="text-xl font-bold text-amber-900">
              15 de enero
            </h3>
            <p className="mt-2 text-sm text-stone-600">
              Tu café llegará a casa.
            </p>
          </article>

        </div>
      </section>

      <section className="rounded-xl bg-amber-100 p-8">
        <h2 className="mb-3 text-2xl font-bold text-stone-900">
          Descubre los cafés de este mes
        </h2>

        <p className="mb-5 text-stone-700">
          Explora nuestra selección de cafés de especialidad
          y descubre sus orígenes y notas de cata.
        </p>

        <Link
          href="/cafes"
          className="inline-block rounded-lg bg-stone-900 px-6 py-3 font-semibold text-white hover:bg-stone-700"
        >
          Ver nuestros cafés
        </Link>
      </section>

    </main>
  );
}
