type Entrada = {
  id: number;
  title: { rendered: string };
};

export default async function PaginaEntradas() {
  let entradas: Entrada[] = [];

  try {
    const res = await fetch(
      'http://localhost/tueste-norte-wp/wp-json/wp/v2/posts?per_page=10',
      { cache: 'no-store' }
    );
    if (res.ok) {
      entradas = await res.json();
    }
  } catch {
    // WordPress no está disponible (por ejemplo, en producción)
  }

  return (
    <main>
      <h1>Últimas entradas del blog</h1>

      {entradas.length === 0 ? (
        <p>El blog no está disponible en este momento.</p>
      ) : (
        entradas.map((entrada) => (
          <article key={entrada.id}>
            <h2>{entrada.title.rendered}</h2>
          </article>
        ))
      )}
    </main>
  );
}