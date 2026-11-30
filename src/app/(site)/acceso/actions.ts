"use server";

import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import type { SupabaseClient } from "@supabase/supabase-js";
import { sendAccessLink, sendPasswordSetupLink } from "@/lib/email";

export type AccesoState = { status: "idle" | "success" | "error"; message?: string };

const SUPER_EMAIL = "efavoleyclub@gmail.com";

const OK: AccesoState = {
  status: "success",
  message:
    "Si tu correo está registrado, te enviamos un enlace para entrar (revisa también spam).",
};

const OK_CLAVE: AccesoState = {
  status: "success",
  message:
    "Si tu correo está registrado, te enviamos un enlace para crear tu contraseña (revisa también spam).",
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ¿El correo pertenece a una cuenta conocida? (jugador aprobado, admin o super admin).
async function esCuentaConocida(admin: SupabaseClient, email: string): Promise<boolean> {
  const [{ data: player }, { data: perfil }] = await Promise.all([
    admin.from("players").select("estado").ilike("email", email).limit(1).maybeSingle(),
    admin.from("profiles").select("role").ilike("email", email).limit(1).maybeSingle(),
  ]);
  const esJugadorAprobado = player?.estado === "aprobado";
  const esAdmin = perfil?.role === "admin" || perfil?.role === "super_admin";
  const esSuper = email === SUPER_EMAIL;
  return esJugadorAprobado || esAdmin || esSuper;
}

function baseUrl(host: string | null, proto: string | null): string {
  const h = host ?? "localhost:3000";
  const p = proto ?? (h.startsWith("localhost") ? "http" : "https");
  return `${p}://${h}`;
}

export async function enviarEnlace(_prev: AccesoState, formData: FormData): Promise<AccesoState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!EMAIL_RE.test(email)) {
    return { status: "error", message: "Escribe un correo válido." };
  }

  const admin = createAdminClient();

  // Mensaje neutro siempre (no revelamos si el correo está registrado).
  if (!(await esCuentaConocida(admin, email))) return OK;

  const h = await headers();
  const base = baseUrl(h.get("host"), h.get("x-forwarded-proto"));

  try {
    const { data } = await admin.auth.admin.generateLink({
      type: "magiclink",
      email,
      options: { redirectTo: `${base}/auth/callback` },
    });
    const hashed = data?.properties?.hashed_token;
    if (hashed) {
      // Sin `next`: /auth/confirm detecta el rol y envía a /admin o /jugador.
      const link = `${base}/auth/confirm?token_hash=${hashed}&type=magiclink`;
      await sendAccessLink(email, link);
    }
  } catch {
    // Mensaje neutro igualmente.
  }

  return OK;
}

// Envía un enlace de autoservicio para crear o restablecer la contraseña.
export async function enviarEnlaceClave(
  _prev: AccesoState,
  formData: FormData
): Promise<AccesoState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!EMAIL_RE.test(email)) {
    return { status: "error", message: "Escribe un correo válido." };
  }

  const admin = createAdminClient();

  // Mensaje neutro siempre (no revelamos si el correo está registrado).
  if (!(await esCuentaConocida(admin, email))) return OK_CLAVE;

  const h = await headers();
  const base = baseUrl(h.get("host"), h.get("x-forwarded-proto"));

  try {
    // Si el jugador nunca entró, aún no existe su usuario de auth: lo creamos
    // (ya confirmado) para poder generarle el enlace de recuperación.
    await admin.auth.admin
      .createUser({ email, email_confirm: true })
      .catch(() => {
        /* ya existe: seguimos */
      });

    const { data } = await admin.auth.admin.generateLink({
      type: "recovery",
      email,
      options: { redirectTo: `${base}/clave` },
    });
    const hashed = data?.properties?.hashed_token;
    if (hashed) {
      const link = `${base}/auth/confirm?token_hash=${hashed}&type=recovery&next=/clave`;
      await sendPasswordSetupLink(email, link);
    }
  } catch {
    // Mensaje neutro igualmente.
  }

  return OK_CLAVE;
}
