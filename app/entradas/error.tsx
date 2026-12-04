'use client';

export default function ErrorEntradas({
    error,
    reset, 
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    return (
        <section className="p-6">
            <h2 className="text-xl font-bold">
                No se pudieron cargar las entradas
            </h2>
            <p className="my-3 text-stone-600">
                Wordpress no está respondiendo. Inténtalo de nuevo.
            </p>
            <button
                type="button"onClick={() => {
                    window.location.reload();
                }}
                
                    className="relative z-10 cursor-pointer rounded-lg bg-amber-800 px-4 py-2 text-white"
                >
                    Volver a intentar
            </button>

        </section>
    );
}
