"use client";

import { useState, useActionState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { enviarEnlaceClave, type AccesoState } from "@/app/(site)/acceso/actions";

const initial: AccesoState = { status: "idle" };

const inputClass =
  "w-full rounded-md border border-efa-ash/40 bg-efa-ink px-4 py-3 text-base text-efa-bone placeholder:text-efa-ash/60 focus:border-efa-red focus:outline-none";

export function PasswordLoginForm() {
  const router = useRouter();
  const [modo, setModo] = useState<"login" | "reset">("login");

  // --- Login con correo + contraseña ---
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const supabase = createClient();
    const { error: e1 } = await supabase.auth.signInWithPassword({ email, password });
    if (e1) {
      setError("Correo o contraseña incorrectos.");
      setLoading(false);
      return;
    }
    try {
      const w = window as unknown as { PasswordCredential?: new (d: unknown) => Credential };
      if (w.PasswordCredential && navigator.credentials?.store) {
        const cred = new w.PasswordCredential({ id: email, password, name: email });
        await navigator.credentials.store(cred);
      }
    } catch {
      /* no todos los navegadores lo soportan */
    }
    // /jugador redirige a /admin si la cuenta es de administrador.
    router.push("/jugador");
    router.refresh();
  }

  // --- Autoservicio: enviar enlace para crear/cambiar contraseña ---
  const [resetState, resetAction, resetPending] = useActionState(enviarEnlaceClave, initial);

  if (modo === "reset") {
    return (
      <form action={resetAction} className="space-y-4">
        <p className="text-sm text-efa-ash">
          Escribe tu correo y te enviamos un enlace para crear (o cambiar) tu contraseña.
        </p>
        <div>
          <label htmlFor="reset-email" className="mb-1 block text-sm font-semibold text-efa-bone">
            Tu correo
          </label>
          <input
            id="reset-email"
            name="email"
            type="email"
            required
            placeholder="tucorreo@ejemplo.com"
            className={inputClass}
          />
        </div>
        <button
          type="submit"
          disabled={resetPending}
          className="w-full rounded-md bg-efa-red px-5 py-3 text-base font-semibold text-efa-chalk transition hover:opacity-90 disabled:opacity-60"
        >
          {resetPending ? "Enviando…" : "Enviar enlace"}
        </button>
        {resetState.status === "success" && (
          <p className="rounded-md border border-green-600/40 bg-green-600/10 p-3 text-sm font-semibold text-green-300">
            {resetState.message}
          </p>
        )}
        {resetState.status === "error" && (
          <p className="text-sm font-semibold text-efa-red">{resetState.message}</p>
        )}
        <button
          type="button"
          onClick={() => setModo("login")}
          className="block w-full text-center text-sm font-semibold text-efa-bone hover:text-efa-red"
        >
          ← Volver a ingresar
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={onLogin} className="space-y-4">
      <div>
        <label htmlFor="login-email" className="mb-1 block text-sm font-semibold text-efa-bone">
          Correo
        </label>
        <input
          id="login-email"
          name="username"
          type="email"
          required
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor="login-password" className="mb-1 block text-sm font-semibold text-efa-bone">
          Contraseña
        </label>
        <input
          id="login-password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={inputClass}
        />
      </div>
      {error && (
        <p role="alert" className="text-sm font-semibold text-efa-red">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-md bg-efa-red px-5 py-3 text-base font-semibold text-efa-chalk transition hover:opacity-90 disabled:opacity-60"
      >
        {loading ? "Entrando…" : "Entrar"}
      </button>
      <button
        type="button"
        onClick={() => setModo("reset")}
        className="block w-full text-center text-sm font-semibold text-efa-bone hover:text-efa-red"
      >
        ¿Primera vez o olvidaste tu contraseña?
      </button>
    </form>
  );
}
