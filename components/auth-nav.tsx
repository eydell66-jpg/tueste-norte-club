"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export function AuthNav() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  async function cerrarSesion() {
    await authClient.signOut();
    router.push("/login");
    router.refresh();
  }

  if (isPending) return null;

  if (!session) {
    return (
      <>
        <Link href="/login" className="hover:text-amber-800">
          Entrar
        </Link>
        <Link
          href="/registro"
          className="rounded-full bg-amber-900 px-4 py-1.5 text-white hover:bg-amber-800"
        >
          Registrarme
        </Link>
      </>
    );
  }

  return (
    <>
      <Link href="/club" className="hover:text-amber-800">
        Mi club
      </Link>
      <span className="text-amber-900">Hola, {session.user.name}</span>
      <button
        onClick={cerrarSesion}
        className="rounded-full border border-stone-300 px-4 py-1.5 hover:border-amber-800 hover:text-amber-800"
      >
        Cerrar sesión
      </button>
    </>
  );
}