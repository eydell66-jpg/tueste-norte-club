import EtiquetaTueste from '@/components/EtiquetaTueste';
import BotonFavorito from '@/components/BotonFavorito';

export default function EjercicioUno() {
  return (
    <main className="min-h-screen bg-stone-50 p-8">
      <h1 className="mb-8 text-3xl font-bold text-stone-900">
        Ejercicio 1 - Componentes React
      </h1>

      <section className="space-y-6 rounded-xl bg-white p-6 shadow">

        <h2 className="text-xl font-semibold text-stone-700">
          Café Colombia Huila
        </h2>

        <EtiquetaTueste nivel="medio" />

        <BotonFavorito nombreCafe="Colombia Huila" />

      </section>
    </main>
  );
}
