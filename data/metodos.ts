export interface Metodo {
  slug: string;
  nombre: string;
  descripcion: string;
  preparacion: string;
}

export const metodos: Metodo[] = [
  {
    slug: 'v60',
    nombre: 'V60',
    descripcion: 'Método de filtrado manual que ofrece un café limpio y aromático.',
    preparacion: 'Utiliza café molido medio, agua caliente y un filtro de papel.'
  },
  {
    slug: 'prensa-francesa',
    nombre: 'Prensa francesa',
    descripcion: 'Método de inmersión que produce un café intenso y con cuerpo.',
    preparacion: 'Añade café molido grueso y agua caliente. Deja reposar y presiona.'
  },
  {
    slug: 'espresso',
    nombre: 'Espresso',
    descripcion: 'Preparación concentrada que destaca por su intensidad y crema.',
    preparacion: 'Utiliza café molido fino y una máquina de espresso.'
  },
  {
    slug: 'aeropress',
    nombre: 'Aeropress',
    descripcion: 'Método versátil que permite preparar cafés equilibrados.',
    preparacion: 'Mezcla café molido con agua caliente y utiliza presión para filtrarlo.'
  }
];