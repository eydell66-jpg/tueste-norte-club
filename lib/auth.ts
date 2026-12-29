import { connection } from "next/server";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { getDb } from "@/db";
import { clientes, planes } from "@/db/schema";
import * as schema from "@/db/auth-schema";

export async function getAuth() {
  await connection();
  const db = await getDb();

  return betterAuth({
    database: drizzleAdapter(db, { provider: "sqlite", schema }),
    secret: process.env.BETTER_AUTH_SECRET,
    baseURL: process.env.BETTER_AUTH_URL,
    emailAndPassword: {
      enabled: true,
    },
    databaseHooks: {
      user: {
        create: {
          after: async (user) => {
            const [plan] = await db
              .select()
              .from(planes)
              .orderBy(planes.id)
              .limit(1);
            if (!plan) return;

            await db
              .insert(clientes)
              .values({
                nombre: user.name,
                email: user.email,
                userId: user.id,
                planId: plan.id,
              })
              .onConflictDoNothing();
          },
        },
      },
    },
  });
}