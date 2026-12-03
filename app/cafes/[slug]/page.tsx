import { notFound } from 'next/navigation';
import { cafes } from '../../data/cafes';

export default async function DetalleCafe({
params,
}: {
params: Promise<{ slug: string }>;
}) {
const { slug } = await params;

console.log('Slug recibido:', slug);
console.log('Cafés disponibles:', cafes.map((c) => c.slug));

const cafe = cafes.find((c) => c.slug === slug);
console.log('Café encontrado:', cafe);

if (!cafe) {
    notFound();
}
return (
    <article>
      <h1>{cafe.nombre}</h1>
      <p>{cafe.origen}</p>
      <p>{cafe.notas}</p>
      <p>Nivel de tueste: {cafe.tueste}</p>
      <p>Precio: {cafe.precio} €</p>
    </article>
  );
}