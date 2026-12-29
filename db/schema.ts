import { relations } from 'drizzle-orm';
import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';
import { user } from './auth-schema';

// PLANES DE SUSCRIPCIÓN
export const planes = sqliteTable('planes', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  nombre: text('nombre').notNull(),
  descripcion: text('descripcion'),
  precioMensual: real('precio_mensual').notNull(),
  gramosMes: integer('gramos_mes').notNull(),
});

// CLIENTES DEL CLUB
export const clientes = sqliteTable('clientes', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  nombre: text('nombre').notNull(),
  email: text('email').notNull().unique(),
    userId: text('user_id').unique().references(() => user.id),

  planId: integer('plan_id')
    .notNull()
    .references(() => planes.id),

  fechaAlta: integer('fecha_alta', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),

  pausadaHasta: integer('pausada_hasta', { mode: 'timestamp' }),
  ultimoCambioPausa: integer('ultimo_cambio_pausa', { mode: 'timestamp' }),
  planSiguienteId: integer('plan_siguiente_id').references(() => planes.id),
  planSiguienteDesde: integer('plan_siguiente_desde', { mode: 'timestamp' }),
  cambiosPlan: integer('cambios_plan').notNull().default(0),
  anioCambios: integer('anio_cambios'),
});

// PEDIDOS MENSUALES
export const pedidos = sqliteTable('pedidos', {
  id: integer('id').primaryKey({ autoIncrement: true }),

  clienteId: integer('cliente_id')
    .notNull()
    .references(() => clientes.id),

  cafe: text('cafe').notNull(),
  mes: text('mes').notNull(),

  estado: text('estado', {
    enum: ['pendiente', 'tostando', 'enviado', 'entregado'],
  })
    .notNull()
    .default('pendiente'),
});

// RELACIONES ENTRE LAS TABLAS
export const planesRelations = relations(planes, ({ many }) => ({
  clientes: many(clientes, { relationName: 'planActual' }),
  clientesConPlanSiguiente: many(clientes, { relationName: 'planSiguiente' }),
}));

export const clientesRelations = relations(clientes, ({ one, many }) => ({
 user: one(user, {
    fields: [clientes.userId],
    references: [user.id],
 }),
  plan: one(planes, {
    fields: [clientes.planId],
    references: [planes.id],
    relationName: 'planActual',
  }),
  planSiguiente: one(planes, {
    fields: [clientes.planSiguienteId],
    references: [planes.id],
    relationName: 'planSiguiente',
  }),
  pedidos: many(pedidos),
}));

export const pedidosRelations = relations(pedidos, ({ one }) => ({
  cliente: one(clientes, {
    fields: [pedidos.clienteId],
    references: [clientes.id],
  }),
}));

export * from './auth-schema';