
import Link from "next/link";
import { cafes } from "@/data/cafes";
import EtiquetaTueste from "@/components/EtiquetaTueste";

export default function PaginaCafes() {
  return (
    <main className="mx-auto min-h-screen max-w-6xl px-6 py-12">
      <section className="mb-10">
        <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-amber-800">
          Tu selección mensual
        </p>

        <h1 className="mb-4 text-4xl font-bold text-stone-900">
          Nuestros cafés
        </h1>

        <p className="max-w-2xl text-stone-600">
          Descubre los cafés seleccionados para este mes.
          Cada uno tiene un origen, aroma y personalidad únicos.
        </p>
      </section>

      <section className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {cafes.map((cafe) => (
          <article
            key={cafe.id}
            className="flex flex-col rounded-xl border border-stone-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
          >
            <div className="mb-5 flex h-36 items-center justify-center rounded-lg bg-amber-50">
              <span className="text-6xl">☕</span>
            </div>

            <p className="mb-2 text-sm text-stone-500">
              Origen: {cafe.origen}
            </p>

            <h2 className="mb-3 text-xl font-bold text-stone-900">
              {cafe.nombre}
            </h2>

            <EtiquetaTueste nivel={cafe.tueste} />

            <h3 className="mb-2 mt-5 text-sm font-semibold">
              Notas de cata
            </h3>

            <p className="mb-5 text-sm text-stone-600">
              {cafe.notas}
            </p>

            <p className="mb-4 text-lg font-bold text-amber-900">
              {cafe.precio.toFixed(2)} €
            </p>

            <Link
              href={`/cafes/${cafe.slug}`}
              className="mt-auto rounded-lg bg-stone-900 px-4 py-3 text-center text-sm font-semibold text-white transition hover:bg-stone-700"
            >
              Ver detalles
            </Link>
          </article>
        ))}
      </section>
    </main>
  );
}
