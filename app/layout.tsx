import type { Metadata } from "next";
import Link from 'next/link';
import "./globals.css";
export const metadata: Metadata = {
  title: 'Club Tueste Norte',
  description: 'Area de clientes de la suscripción mensual de Tueste Norte',

};

export default function RootLayout({ 
  children,  
}: {
  children: React.ReactNode;
}) {
   return (
    <html
      lang="es">
        <body className="min-h-screen bg-stone-50 text-stone-900">
          <header className="border-b border-stone-200 bg-white">
           <nav className="mx-auto flex max-w-4xl items-center gap-6 p-4 text-amber-900">
              <Link href="/" className="font-bold">
                  Club Tueste Norte
              </Link>
              <Link href="/metodos">Métodos</Link>
              <Link href="/cafes">Cafés del mes</Link>
              <Link href="/suscripcion">Suscripción</Link>
</nav>
          </header>
          <main className="mx-auto max-w-4xl p-4">{children}</main>  
          
        </body>
    </html>
  );
}
