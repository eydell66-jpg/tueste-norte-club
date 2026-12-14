'use client';

import { useState } from 'react';

interface BotonFavoritoProps {
  nombreCafe: string;
}

export default function BotonFavorito({ nombreCafe }: BotonFavoritoProps) {

  const [favorito, setFavorito] = useState(false);

  return (
    <button
      onClick={() => setFavorito(!favorito)}
      className="rounded-lg bg-stone-100 px-4 py-2 text-sm font-medium text-stone-800 hover:bg-stone-200 transition"
    >
      {favorito ? '★ En favoritos' : '☆ Añadir a favoritos'}
    </button>
  );
}
