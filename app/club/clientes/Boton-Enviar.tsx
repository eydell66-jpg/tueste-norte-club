'use client';

import { useFormStatus } from 'react-dom';

export function BotonEnviar() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="rounded-lg bg-stone-900 px-6 py-3 font-semibold text-white hover:bg-stone-700 disabled:opacity-50"
    >
      {pending ? 'Enviando...' : 'Registrar cliente'}
    </button>
  );
}