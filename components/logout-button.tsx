"use client";

import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export function LogoutButton() {
  const router = useRouter();

  return (
    <button
      onClick={async () => {
        await authClient.signOut();
        router.push("/login");
        router.refresh();
      }}
      className="rounded-lg border border-stone-300 px-4 py-2 font-semibold hover:border-amber-800 hover:text-amber-800"
    >
      Cerrar sesión
    </button>
  );
}