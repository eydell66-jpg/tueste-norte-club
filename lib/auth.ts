import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "@/db";
import { clientes, planes } from "@/db/schema";
import * as schema from "@/db/auth-schema";

export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "sqlite", schema }),
  emailAndPassword: {
    enabled: true,
  },
  databaseHooks: {
    user: {
      create: {
        after: async (user) => {
          const [plan] = await db.select().from(planes).orderBy(planes.id).limit(1);
          if (!plan) return; // no hay planes creados

          await db
            .insert(clientes)
            .values({
              nombre: user.name,
              email: user.email,
              userId: user.id,
              planId: plan.id,
            })
            .onConflictDoNothing(); // el email ya era de un cliente
        },
      },
    },
  },
});