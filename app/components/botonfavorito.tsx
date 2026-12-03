'use client';

import { useState } from 'react';

export default function BotonFavorito() {
    const [favorito, setFavorito] = useState(false);

        return (
            <button onClick={() => setFavorito(!favorito)}
            className="rounded-lg border px-4 py-2 text-sm font-medium"
            >
                {favorito ? '★ En favoritos' : '☆ Añadir a favoritos'}
            </button>
        );
}   