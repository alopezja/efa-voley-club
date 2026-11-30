"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function CrearClaveForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError("La contraseña debe tener al menos 8 caracteres.");
      return;
    }
    if (password !== confirm) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    setLoading(true);
    const supabase = createClient();
    const { error: e1 } = await supabase.auth.updateUser({ password });
    if (e1) {
      setError("No se pudo guardar la contraseña. Pide un enlace nuevo e inténtalo otra vez.");
      setLoading(false);
      return;
    }
    // Lista: entramos al portal (requireJugador redirige a /admin si es admin).
    router.push("/jugador");
    router.refresh();
  }

  const inputClass =
    "w-full rounded-md border border-efa-ash/40 bg-efa-ink px-4 py-3 text-base text-efa-bone placeholder:text-efa-ash/60 focus:border-efa-red focus:outline-none";

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label htmlFor="password" className="mb-1 block text-sm font-semibold text-efa-bone">
          Nueva contraseña
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="new-password"
          value={password}
          onChange={(ev) => setPassword(ev.target.value)}
          className={inputClass}
        />
        <p className="mt-1 text-xs text-efa-ash">Mínimo 8 caracteres.</p>
      </div>
      <div>
        <label htmlFor="confirm" className="mb-1 block text-sm font-semibold text-efa-bone">
          Repite la contraseña
        </label>
        <input
          id="confirm"
          name="confirm"
          type="password"
          required
          autoComplete="new-password"
          value={confirm}
          onChange={(ev) => setConfirm(ev.target.value)}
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
        {loading ? "Guardando…" : "Guardar y entrar"}
      </button>
    </form>
  );
}
