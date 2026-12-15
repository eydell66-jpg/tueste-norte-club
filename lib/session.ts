import { headers } from "next/headers";
import { getAuth } from "@/lib/auth";

export async function getSession() {
  const h = await headers();
  const auth = await getAuth();
  return auth.api.getSession({ headers: h });
}