
import Link from "next/link";
import { notFound } from "next/navigation";
import { cafes } from "@/data/cafes";
import EtiquetaTueste from "@/components/EtiquetaTueste";

interface Props {
  params: Promise<{
    slug: string;
  }>;
}

export function generateStaticParams() {
  return cafes.map((c) => ({ slug: c.slug }));
}

export default async function DetalleCafe({ params }: Props) {
  const { slug } = await params;

  const cafe = cafes.find((item) => item.slug === slug);

  if (!cafe) {
    notFound();
  }

  return (
    <main className="mx-auto min-h-screen max-w-4xl px-6 py-12">
      <Link
        href="/cafes"
        className="mb-8 inline-block font-semibold text-amber-900 hover:underline"
      >
        ← Volver a los cafés
      </Link>

      <article className="rounded-2xl border border-stone-200 bg-white p-8 shadow-sm">
        <div className="mb-8 flex h-56 items-center justify-center rounded-xl bg-amber-50">
          <span className="text-8xl">☕</span>
        </div>

        <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-amber-800">
          Café de especialidad
        </p>

        <h1 className="mb-4 text-4xl font-bold text-stone-900">
          {cafe.nombre}
        </h1>

        <p className="mb-6 text-stone-600">
          Origen: {cafe.origen}
        </p>

        <div className="mb-8">
          <EtiquetaTueste nivel={cafe.tueste} />
        </div>

        <h2 className="mb-3 text-xl font-bold text-stone-900">
          Notas de cata
        </h2>

        <p className="mb-8 text-stone-600">
          {cafe.notas}
        </p>

        <div className="border-t border-stone-200 pt-6">
          <p className="text-sm text-stone-500">Precio</p>

          <p className="text-3xl font-bold text-amber-900">
            {cafe.precio.toFixed(2)} €
          </p>
        </div>
      </article>
    </main>
  );
}
