import { Suspense } from 'react';

type Entrada = {
  id: number;
  title: {
    rendered: string;
  };
};

async function ContenidoEntradas() {
  const respuesta = await fetch(
    'http://localhost/tueste-norte-wp/wp-json/wp/v2/posts',
        { cache: 'no-store' }
  );

  if (!respuesta.ok) {
    throw new Error('No se pudieron cargar las entradas de WordPress');
  }

  const entradas: Entrada[] = await respuesta.json();

  return (
    <section className="p-6">
      <h1 className="mb-6 text-3xl font-bold">
        Entradas de WordPress
      </h1>

      {entradas.map((entrada) => (
        <article key={entrada.id} className="mb-4 rounded-xl border p-4">
          <h2 className="text-xl font-semibold">
            {entrada.title.rendered}
          </h2>
        </article>
      ))}

      
    </section>
  );
}

export default function PaginaEntradas() {
  return (
    <Suspense fallback={<p className="p-6">Cargando entradas...</p>}>
      <ContenidoEntradas />
    </Suspense>
  );
}