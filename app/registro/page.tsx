"use client";

import { useState, type SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export default function RegistroPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setCargando(true);
    const formData = new FormData(e.currentTarget);

    const { error } = await authClient.signUp.email({
      name: formData.get("nombre") as string,
      email: formData.get("email") as string,
      password: formData.get("password") as string,
    });

    setCargando(false);
    if (error) {
      setError(error.message ?? "No se ha podido crear la cuenta");
      return;
    }
    router.push("/club");
    router.refresh();
  }

  return (
    <main>
      <h1>Crea tu cuenta del Club Tueste Norte</h1>
      <form onSubmit={handleSubmit}>
        <label>
          Nombre
          <input name="nombre" required />
        </label>
        <label>
          Email
          <input name="email" type="email" required />
        </label>
        <label>
          Contraseña
          <input name="password" type="password" minLength={8} required />
        </label>
        <button disabled={cargando}>
          {cargando ? "Creando cuenta…" : "Registrarme"}
        </button>
        {error && <p role="alert">{error}</p>}
      </form>
    </main>
  );
}