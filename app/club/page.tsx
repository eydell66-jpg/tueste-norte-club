import Link from "next/link";

export default function ClubPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="text-3xl font-bold text-amber-900">
        Bienvenida al Club Tueste Norte
      </h1>
      <p className="mt-2 text-stone-600">
        Desde aquí puedes consultar tu suscripción y tus pedidos.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <Link
          href="/club/suscripcion"
          className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm hover:border-amber-800"
        >
          <h2 className="text-lg font-bold text-amber-900">Mi suscripción</h2>
          <p className="mt-1 text-sm text-stone-600">
            Tu plan, el precio y los gramos de cada mes.
          </p>
        </Link>

        <Link
          href="/club/pedidos"
          className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm hover:border-amber-800"
        >
          <h2 className="text-lg font-bold text-amber-900">Mis pedidos</h2>
          <p className="mt-1 text-sm text-stone-600">
            El café de cada mes y cómo va su envío.
          </p>
        </Link>
        <Link href="/club/perfil"></Link>
      </div>
    </main>
  );
}