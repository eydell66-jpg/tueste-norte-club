import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AuthNav } from "@/components/auth-nav";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Tueste Norte Club",
  description: "Tu club de café de especialidad.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-stone-50 text-stone-900">
        <header className="border-b border-stone-200 bg-white">
          <nav className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-6 py-5">
            <Link href="/" className="text-xl font-bold text-amber-900">
              Tueste Norte Club
            </Link>

            <div className="flex flex-wrap gap-5 text-sm font-medium">
              <Link href="/" className="hover:text-amber-800">
                Inicio
              </Link>

              <Link href="/cafes" className="hover:text-amber-800">
                Cafés
              </Link>

              <Link
                href="/ejercicios/ejercicio-3/entradas"
                className="hover:text-amber-800"
              >
                Entradas
              </Link>
              <Link
                href="/ejercicios/ejercicio-2/metodos"
                className="hover:text-amber-800"
              >
                Metodos
              </Link>
              
              <AuthNav />
            </div>
          </nav>
        </header>

        <div className="flex-1">{children}</div>

        <footer className="bg-stone-900 px-6 py-6 text-center text-sm text-white">
          © 2026 Tueste Norte Club · Café de especialidad
        </footer>
      </body>
    </html>
  );
}
