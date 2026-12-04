
'use client';

import { useState } from 'react';

export default function SelectorBolsas() {
  const [bolsas, setBolsas] = useState(2);

  return (
    <article className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
      <h2 className="text-xl font-semibold text-amber-800">
        Selecciona tus bolsas
      </h2>

      <p className="mt-2 text-stone-600">
        Elige cuántas bolsas de café quieres recibir cada mes.
      </p>

      <div className="mt-4 flex items-center gap-4">
        <button
          type="button"
          onClick={() => setBolsas(Math.max(1, bolsas - 1))}
          disabled={bolsas === 1}
          className="rounded-lg border border-stone-300 px-4 py-2 disabled:opacity-40 text-stone-600"
        >
          −
        </button>

        <span className="text-xl font-bold text-stone-600">{bolsas}</span>

        <button
          type="button"
          onClick={() => setBolsas(Math.min(5, bolsas + 1))}
          disabled={bolsas === 5}
          className="rounded-lg border border-stone-300 px-4 py-2 disabled:opacity-40 text-stone-600"
        >
          +
        </button>
      </div>

      <p className="mt-3 text-sm text-stone-500">
        Cada bolsa contiene 250 g de café. Puedes seleccionar entre 1 y 5 bolsas.
      </p>
    </article>
  );
}
