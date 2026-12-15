"use client";

import { useState, type SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setCargando(true);
    const formData = new FormData(e.currentTarget);

    const { error } = await authClient.signIn.email({
      email: formData.get("email") as string,
      password: formData.get("password") as string,
    });

    setCargando(false);
    if (error) {
      setError(error.message ?? "No se ha podido iniciar sesión");
      return;
    }
    router.push("/club");
    router.refresh();
  }

 return (
  <main className="px-6 py-16">
    <div className="mx-auto w-full max-w-md rounded-2xl border border-stone-200 bg-white p-8 shadow-sm">
      <h1 className="text-2xl font-bold text-amber-900">Entra en el club</h1>
      <p className="mt-1 text-stone-600">Tu café de especialidad te espera.</p>

      <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Email
          <input
            name="email"
            type="email"
            required
            className="rounded-lg border border-stone-300 px-3 py-2 font-normal focus:border-amber-800 focus:outline-none focus:ring-2 focus:ring-amber-800/30"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Contraseña
          <input
            name="password"
            type="password"
            required
            className="rounded-lg border border-stone-300 px-3 py-2 font-normal focus:border-amber-800 focus:outline-none focus:ring-2 focus:ring-amber-800/30"
          />
        </label>
        <button
          disabled={cargando}
          className="rounded-lg bg-amber-900 py-2.5 font-semibold text-white hover:bg-amber-800 disabled:opacity-60"
        >
          {cargando ? "Entrando…" : "Entrar"}
        </button>
        {error && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}
      </form>

      <p className="mt-6 text-center text-sm text-stone-600">
        ¿No tienes cuenta?{" "}
        <Link href="/registro" className="font-semibold text-amber-900 hover:underline">
          Regístrate
        </Link>
      </p>
    </div>
  </main>
);
}