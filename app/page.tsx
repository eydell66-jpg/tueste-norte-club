import Link from 'next/link';
import EtiquetaTueste from './components/EtiquetaTueste';
import BotonFavorito from './components/BotonFavorito';

export default function PaginaInicio() {
  return (
    <section className="space-y-6 p-6">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wider text-amber-800">
          Club Tueste Norte
        </p>

        <h1 className="mt-2 text-3xl font-bold">
          Bienvenido al club
        </h1>

        <p className="mt-2 text-stone-600">
          Tu espacio para descubrir nuevos cafés de especialidad.
        </p>
      </header>

      <article className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold text-amber-800">
            Club Especialidad
          </h2>

          <span className="rounded-full bg-green-100 px-3 py-1 text-sm font-medium text-green-800">
            Activa
          </span>
        </div>

        <Link
          href="/suscripcion"
          className="mt-5 inline-block rounded-lg bg-amber-800 px-4 py-2 font-semibold text-white hover:bg-amber-900"
        >
          Consultar mi suscripción
        </Link>
      </article>
    </section>
  );
}
