import Link from 'next/link';
import { notFound } from 'next/navigation';
import { metodos } from '@/data/metodos';

interface Props {
  params: Promise<{
    slug: string;
  }>;
}

export function generateStaticParams() {
  return metodos.map((m) => ({ slug: m.slug }));
}

export default async function DetalleMetodo({ params }: Props) {
  const { slug } = await params;

  const metodo = metodos.find((item) => item.slug === slug);

  if (!metodo) {
    notFound();
  }

  return (
    <main className="min-h-screen bg-stone-50 p-8">
      <article className="mx-auto max-w-2xl rounded-xl bg-white p-8 shadow">
        <h1 className="mb-4 text-3xl font-bold text-stone-900">
          {metodo.nombre}
        </h1>

        <p className="mb-6 text-stone-600">
          {metodo.descripcion}
        </p>

        <h2 className="mb-2 text-xl font-semibold">
          ¿Cómo se prepara?
        </h2>

        <p className="mb-6 text-stone-700">
          {metodo.preparacion}
        </p>

        <Link
          href="/ejercicios/ejercicio-2/metodos"
          className="font-semibold text-amber-800 hover:underline"
        >
          ← Volver a los métodos
        </Link>
      </article>
    </main>
  );
}
