export interface Cafe {
    slug: string;
    nombre: string;
    origen: string;
    notas: string;
}

export const cafes: Cafe[] = [
    {
        slug: 'etiopia-yirgacheffe',
        nombre: 'Etiopía Yirgacheffe',
        origen: 'Etiopía, yitgacheffe 1900m',
        notas: 'Jazmin, cítricos y naranja',
    },
    {
        slug: 'colombia-huila',
        nombre: 'Colombia Huila',
        origen: 'Colombia, Huila 1800m',
        notas: 'Chocolate, caramelo y frutos rojos',

    },
    {
        slug: 'guatemala-antigua',
        nombre: 'Guatemala Antigua',
        origen: 'Guatemala, Antigua 1750m',
        notas: 'Cacao, especias y naranja',
    },
    {
        slug: 'brasil-cerrado',
        nombre: 'Brasil Cerrado',
        origen: 'Brasil, Cerrado 1200m',
        notas: 'Avellana, chocolate y nueces',

    },
];