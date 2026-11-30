import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { CrearClaveForm } from "@/components/jugador/crear-clave-form";

export const metadata: Metadata = {
  title: "Crear contraseña",
  description: "Crea o cambia tu contraseña de EFA Voley Club.",
  robots: { index: false, follow: false },
};

export default async function ClavePage() {
  const user = await getCurrentUser();

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-sm flex-col justify-center px-4 py-12">
      <div className="mb-8 flex flex-col items-center gap-4 text-center">
        <Image
          src="/brand/efa-logo.jpg"
          alt="EFA Voley Club"
          width={88}
          height={88}
          className="rounded-full"
          priority
        />
        <h1 className="text-3xl">Crea tu contraseña</h1>
      </div>

      {user ? (
        <CrearClaveForm />
      ) : (
        <div className="space-y-4 text-center">
          <p className="text-sm text-efa-ash">
            Este enlace no es válido o ya caducó. Pide uno nuevo desde la pantalla de
            ingreso.
          </p>
          <Link
            href="/acceso"
            className="inline-block rounded-md bg-efa-red px-5 py-3 text-base font-semibold text-efa-chalk transition hover:opacity-90"
          >
            Ir a ingresar
          </Link>
        </div>
      )}
    </div>
  );
}
