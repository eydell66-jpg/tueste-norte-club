import { db } from './index';
import { planes, clientes, pedidos } from './schema';

async function seed() {
  await db.insert(planes).values([
    {
      nombre: 'Descubrimiento',
      descripcion: 'Un origen distinto cada mes',
      precioMensual: 14.9,
      gramosMes: 250,
    },
    {
      nombre: 'Cafetero serio',
      descripcion: 'Dos orígenes al mes, tueste a elegir',
      precioMensual: 26.9,
      gramosMes: 500,
    },
  ]);

  await db.insert(clientes).values([
    {
      nombre: 'Ana Ferreiro',
      email: 'ana@ejemplo.com',
      planId: 1,
    },
  ]);

  await db.insert(pedidos).values([
    {
      clienteId: 1,
      cafe: 'Etiopía Yirgacheffe',
      mes: '2026-08',
    },
  ]);

  console.log('Seed completado');
}

seed();
