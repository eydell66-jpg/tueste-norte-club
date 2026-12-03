import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { cafes } from '../../data/cafes';

async function ContenidoCafe({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const cafe = cafes.find((c) => c.slug === slug);

  if (!cafe) {
    notFound();
  }

  return (
    <article className="p-6">
      <h1 className="text-3xl font-bold">{cafe.nombre}</h1>
      <p>{cafe.origen}</p>
      <p>{cafe.notas}</p>
      <p>Nivel de tueste: {cafe.tueste}</p>
      <p>Precio: {cafe.precio} €</p>
    </article>
  );
}

export default function DetalleCafe({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<p className="p-6">Cargando café...</p>}>
      <ContenidoCafe params={params} />
    </Suspense>
  );
}