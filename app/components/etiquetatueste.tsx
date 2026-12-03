type EtiquetaTuesteProps = {
    tueste: 'claro' | 'medio' | 'oscuro';
};

export default function EtiquetaTueste({ 
    tueste,
}: EtiquetaTuesteProps) {
    const colores = {
        claro: 'bg-amber-100 text-amber-800',
        medio: 'bg-amber-300 text-amber-950',
        oscuro: 'bg-amber-900 text-amber-50',
    };

    return (
        <span className={`rounded-full px-3 py-1 text-sm font-medium ${colores[tueste]}`}
        >
            Tueste {tueste}
        </span>
        
    );
} 