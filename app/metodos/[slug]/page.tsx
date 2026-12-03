import { Suspense } from 'react';
import { notFound } from 'next/navigation';

const metodos = [
  {
    slug: 'v60',
    nombre: 'V60',
    descripcion: 'Método de filtrado que ofrece una taza limpia y aromática.',
  },
  {
    slug: 'prensa-francesa',
    nombre: 'Prensa francesa',
    descripcion: 'Preparación que proporciona un café con cuerpo.',
  },
  {
    slug: 'espresso',
    nombre: 'Espresso',
    descripcion: 'Café concentrado, intenso y con cuerpo.',
  },
  {
    slug: 'aeropress',
    nombre: 'Aeropress',
    descripcion: 'Método versátil que permite preparar un café equilibrado.',
  },
];

async function ContenidoMetodo({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const metodo = metodos.find((item) => item.slug === slug);

  if (!metodo) {
    notFound();
  }

  return (
    <article className="p-6">
      <h1 className="text-3xl font-bold">{metodo.nombre}</h1>
      <p className="mt-3 text-stone-600">{metodo.descripcion}</p>
    </article>
  );
}

export default function DetalleMetodo({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<p className="p-6">Cargando método...</p>}>
      <ContenidoMetodo params={params} />
    </Suspense>
  );
}