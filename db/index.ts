import { connection } from "next/server";
import { drizzle } from "drizzle-orm/d1";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import * as schema from "./schema";

export async function getDb() {
  await connection(); // espera a una petición real
  const { env } = await getCloudflareContext({ async: true });
  return drizzle(env.DB, { schema });
}