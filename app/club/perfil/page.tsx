import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { LogoutButton } from "@/components/logout-button";

export default async function PerfilPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="mb-6 text-3xl font-bold text-amber-900">Mi perfil</h1>

      <article className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
        <p className="text-sm text-stone-500">Nombre</p>
        <p className="font-semibold">{session.user.name}</p>

        <p className="mt-4 text-sm text-stone-500">Email</p>
        <p className="font-semibold">{session.user.email}</p>

        <div className="mt-6">
          <LogoutButton />
        </div>
      </article>
    </main>
  );
}