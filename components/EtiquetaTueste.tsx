type NivelTueste = 'claro' | 'medio' | 'oscuro';

interface EtiquetaTuesteProps {
  nivel: NivelTueste;
}

export default function EtiquetaTueste({ nivel }: EtiquetaTuesteProps) {

  const colores = {
    claro: 'bg-amber-100 text-amber-800',
    medio: 'bg-orange-200 text-orange-900',
    oscuro: 'bg-stone-800 text-white'
  };

  return (
    <span className={`px-3 py-1 rounded-full text-sm font-medium ${colores[nivel]}`}>
      Tueste {nivel}
    </span>
  );
}
