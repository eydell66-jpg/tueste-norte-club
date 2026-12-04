import Link from 'next/link';
import { cafes } from '../data/cafes';
import EtiquetaTueste from '../components/EtiquetaTueste';
import BotonFavorito from '../components/BotonFavorito';


export default function CatalogoCafes() {
    return (
        <section className="p-6">
            <header className='mb-8'>
                <h1 className='text-3xl font-bold'>Nuestros cafés</h1>
                <p className='mt-2 text-stone-600'>
                    Descubre los nuevos cafés seleccionados para los socios del club Tueste Norte.
                </p>

            </header>
            <div className='grid gap-6 sm:grid-cols-2'>
                { cafes.map((cafe) => (
                    <article key={cafe.id}
                    className='rounded-xl border border-stone-200 bg-white p-5 shadow-sm'
                    >
                        <h2 className='text-xl font-semibold text-amber-800'>{cafe.nombre}</h2>

                        <p className='mt-2 text-sm text-amber-800'>
                            Origen:{cafe.origen}
                        </p>
                        <p className='mt-3 text-amber-800'>
                            <strong>Notas de cata:</strong>{cafe.notas}
                        </p>
                        <div className='mt-4'>
                            <EtiquetaTueste tueste={cafe.tueste} />
                            <BotonFavorito />
                        </div>
                        <p className='mt-4 text-lg font-bold text-amber-800'>
                            {cafe.precio.toFixed(2)} €
                        </p>
                        <Link href={`/cafes/${cafe.slug}`}
                        className='mt-4 inline-block rounded-lg bg-amber-800 px-4 py-2 text-while hover:bg-amber-900 '
                        >
                            Ver detalles
                        </Link>
                    </article>
                ))}
            </div>


        </section>
    );
}