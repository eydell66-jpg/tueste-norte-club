'use client';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="min-h-screen bg-stone-50 p-8">
      <h2 className="mb-4 text-2xl font-bold text-red-800">
        Ha ocurrido un error
      </h2>

      <p className="mb-6 text-stone-700">
        {error.message}
      </p>

      <button
        onClick={() => reset()}
        className="rounded-lg bg-stone-900 px-5 py-3 text-white"
      >
        Intentar de nuevo
      </button>
    </main>
  );
}
