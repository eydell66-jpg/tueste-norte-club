'use client';

import { useState } from 'react';

export default function SelectorBolsas() {
  const [bolsas, setBolsas] = useState(1);

  return (
    <div className="mt-4">
      <p className="mb-3 text-sm text-stone-600">
        Elige cuántas bolsas quieres recibir cada mes:
      </p>

      <div className="flex items-center gap-4">
        <button
          onClick={() => setBolsas(bolsas - 1)}
          disabled={bolsas <= 1}
          className="rounded-lg border border-stone-300 px-4 py-2 text-lg hover:bg-stone-100 disabled:opacity-40"
        >
          −
        </button>

        <span className="min-w-24 text-center font-semibold">
          {bolsas} {bolsas === 1 ? 'bolsa' : 'bolsas'}
        </span>

        <button
          onClick={() => setBolsas(bolsas + 1)}
          disabled={bolsas >= 5}
          className="rounded-lg border border-stone-300 px-4 py-2 text-lg hover:bg-stone-100 disabled:opacity-40"
        >
          +
        </button>
      </div>

      <p className="mt-3 text-sm text-amber-900">
        Tu suscripción incluye {bolsas} {bolsas === 1 ? 'bolsa' : 'bolsas'} al mes.
      </p>
    </div>
  );
}