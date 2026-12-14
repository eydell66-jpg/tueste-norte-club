import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import * as schema from './schema';

// Abrimos la base de datos SQLite
const sqlite = new Database('data/club.db');

// Conectamos Drizzle con el esquema
export const db = drizzle(sqlite, { schema });
