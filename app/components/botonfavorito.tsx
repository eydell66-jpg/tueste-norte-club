'use client';

import { useState } from 'react';

export default function BotonFavorito() {
    const [favorito, setFavorito] = useState(false);

        return (
            <button onClick={() => setFavorito(!favorito)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                favorito
                ? 'bg-stone-400  text-white'
                : 'border border-stone-700 bg-stone-700 text-white hover:bg-stone-400'
                }`} 
            >
                {favorito ? '★ En favoritos' : '☆ Añadir a favoritos'}
            </button>
        );
}   