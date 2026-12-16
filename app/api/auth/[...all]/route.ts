import { getAuth } from "@/lib/auth";

async function handler(request: Request) {
  try {
    const auth = await getAuth();
    return await auth.handler(request);
  } catch (e) {
    const err = e as Error;
    return Response.json(
      { ok: false, mensaje: err.message, pila: err.stack?.split("\n").slice(0, 6) },
      { status: 500 }
    );
  }
}

export { handler as GET, handler as POST };