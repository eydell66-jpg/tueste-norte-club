import EtiquetaTueste from './components/EtiquetaTueste';
import BotonFavorito from './components/BotonFavorito';

export default function PaginaInicio() {
  return (
    <section className="p-6">
      <h1 className="text-3xl font-bold">Bienvenida al club</h1>

      <p className="mt-2 text-stone-600">
        Tu suscripción mensual de café de especialidad.
      </p>

      <div className="mt-6 space-y-4">
        <h2 className="text-xl font-semibold">Café de prueba: Etiopía Sidamo</h2>

        <EtiquetaTueste tueste="claro" />

        <BotonFavorito />
      </div>
    </section>
  );
}