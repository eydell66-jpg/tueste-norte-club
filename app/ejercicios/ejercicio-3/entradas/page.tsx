type Entrada = {
  id: number;
  title: { rendered: string };
};

export default async function PaginaEntradas() {
  const res = await fetch(
    'http://localhost/tueste-norte-wp/wp-json/wp/v2/posts?per_page=10',
    { cache: 'no-store' }
  );

  if (!res.ok) {
    throw new Error('No se pudieron cargar las entradas');
  }

  const entradas: Entrada[] = await res.json();

  return (
    <main>
      <h1>Últimas entradas del blog</h1>

      {entradas.map((entrada) => (
        <article key={entrada.id}>
          <h2>{entrada.title.rendered}</h2>
        </article>
      ))}
    </main>
  );
}