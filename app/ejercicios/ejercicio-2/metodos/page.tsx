import Link from 'next/link';
import { metodos } from '@/data/metodos';

export default function PaginaMetodos() {
  return (
    <main className="min-h-screen bg-stone-50 p-8">
      <h1 className="mb-8 text-3xl font-bold text-stone-900">
        Nuestros métodos de preparación
      </h1>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {metodos.map((metodo) => (
          <article
            key={metodo.slug}
            className="rounded-xl bg-white p-6 shadow"
          >
            <h2 className="mb-3 text-xl font-bold text-stone-900">
              {metodo.nombre}
            </h2>

            <p className="mb-5 text-sm text-stone-600">
              {metodo.descripcion}
            </p>

            <Link
              href={`/ejercicios/ejercicio-2/metodos/${metodo.slug}`}
              className="font-semibold text-amber-800 hover:underline"
            >
              Ver detalles →
            </Link>
          </article>
        ))}
      </div>
    </main>
  );
}
