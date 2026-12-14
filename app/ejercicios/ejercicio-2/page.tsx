import Link from 'next/link';

export default function InicioEjercicioDos() {
  return (
    <main className="min-h-screen bg-stone-50 p-8">
      <h1 className="mb-4 text-3xl font-bold text-stone-900">
        Métodos de preparación
      </h1>

      <p className="mb-6 text-stone-600">
        Descubre diferentes formas de preparar tu café de especialidad.
      </p>

      <Link
        href="/ejercicios/ejercicio-2/metodos"
        className="inline-block rounded-lg bg-stone-900 px-6 py-3 text-white hover:bg-stone-700"
      >
        Ver métodos de café
      </Link>
    </main>
  );
}
