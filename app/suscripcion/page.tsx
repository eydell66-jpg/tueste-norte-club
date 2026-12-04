import SelectorBolsas from '../components/SelectorBolsas';
export default function PaginaSuscripcion() {
  return (
    <section className="space-y-6 p-4 sm:p-6">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wider text-amber-800">
          Club Tueste Norte
        </p>
        <h1 className="mt-2 text-3xl font-bold">
          Mi suscripción
        </h1>
        <p className="mt-2 text-stone-600">
          Consulta los detalles de tu plan mensual de café.
        </p>
      </header>

      {/* Estado de la suscripción */}
      <article className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold text-amber-800">Estado de tu suscripción</h2>
          <span className="rounded-full bg-green-100 px-3 py-1 text-sm font-medium text-green-800">
            Activa
          </span>
        </div>

        <p className="mt-4 text-2xl font-bold text-stone-600">Club Especialidad</p>
        <p className="mt-1 text-stone-600">
          Plan mensual de café de especialidad
        </p>
      </article>

      {/* Resumen del plan */}
      <div className="grid gap-4 sm:grid-cols-2">
        <article className="rounded-xl border border-stone-200 bg-white p-5">
          <p className="text-sm text-amber-800">Cuota mensual</p>
          <p className="mt-2 text-2xl font-bold text-stone-600">24,90 €</p>
        </article>

        <article className="rounded-xl border border-stone-200 bg-white p-5">
          <p className="text-sm text-stone-500">Próximo envío</p>
          <p className="mt-2 text-2xl font-bold text-stone-600">15 de diciembre</p>
        </article>

        <article className="rounded-xl border border-stone-200 bg-white p-5">
          <p className="text-sm text-amber-800">Cafés incluidos</p>
          <p className="mt-2 text-2xl font-bold text-stone-600">2 paquetes</p>
          <p className="mt-1 text-sm text-amber-800">
            250 g cada uno
          </p>
        </article>

        <article className="rounded-xl border border-stone-200 bg-white p-5">
          <p className="text-sm text-amber-800">Frecuencia</p>
          <p className="mt-2 text-2xl font-bold text-stone-600">Mensual</p>
        </article>
        <SelectorBolsas />
      </div>

      {/* Próximo envío */}
      <article className="rounded-xl border border-stone-200 bg-white p-5">
        <h2 className="text-xl font-semibold text-amber-800">Tu próximo envío</h2>
        <p className="mt-2 text-amber-800">
          Recibirás una selección de dos cafés de especialidad,
          elegidos para descubrir nuevos orígenes y sabores.
        </p>
        <p className="mt-3 text-sm text-amber-800">
          Los datos mostrados son de ejemplo para este prototipo.
        </p>
      </article>
    </section>
  );
}
