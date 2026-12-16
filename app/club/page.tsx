import Link from "next/link";


export default function ClubPage() {
  return (
    <main>
      <h1>Bienvenida al Club Tueste Norte</h1>
      <Link href="/club/pedidos">Ver mis pedidos</Link>
      <Link href="/club/suscripcion">Ver mi suscripción</Link>
    </main>
  );
}