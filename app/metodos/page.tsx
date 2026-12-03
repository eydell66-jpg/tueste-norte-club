const metodos = [
    {
        slug: 'v60',
        nombre: 'V60',
        descripcion: 'Método de filtrado que ofrece una taza limpia y aromatica.',
    },
    {
        slug: 'prensa-francesa',
        nombre: 'Prensa Francesa',
        descipcion: 'Preparación que proporciona un café con cuerpo.',

    },
     {
        slug: 'espresso',
        nombre: 'Escpresso',
        descripcion: 'Café concentrado, intenso y con cuerpo.',
    },
    {
        slug: 'aeropress',
        nombre: 'Aeropress',
        descripcion: 'Método versátil que permite preparar un café equilibrado.',
    },
];
import Link from 'next/link';

export default function PaginaMetodos() {
    return (
        <section className="p-6">
            <h1 className="mb-6 text-3xl font-bold ">Métodos de Preparación</h1>

                <div className="grid gap-4 sm:grid-cols-2 ">
                    {metodos.map((metodo) => (
                        <article key={metodo.slug} className="rounded-xl border p-4">
                            <h2 className="text-xl font-semibold">{metodo.nombre}</h2>
                            <p className="my-2 text-stone-600">{metodo.descripcion}</p>
                        
                        <Link href={`/metodos/${metodo.slug}`}
                        className="font-medium text-amber-800 underline"
                        >
                            Ver método
                        </Link>
                        </article>
                    ))}
                </div>
        </section>
    );
}