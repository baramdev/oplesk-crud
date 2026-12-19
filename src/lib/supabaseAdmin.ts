import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export function crearClienteSupabaseAdmin(): SupabaseClient {
  const url = process.env.SUPABASE_URL;
  const claveSecreta =
    process.env.SUPABASE_SECRET_KEY ??
    process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !claveSecreta) {
    throw new Error("Configuración de Supabase incompleta en el servidor");
  }

  return createClient(url, claveSecreta, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
