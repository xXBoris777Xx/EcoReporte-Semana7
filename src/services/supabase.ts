import "react-native-url-polyfill/auto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const URL_SUPABASE = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
const CLAVE_PUBLICA =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

let cliente: SupabaseClient | null = null;

export function supabaseConfigurado(): boolean {
  return Boolean(
    URL_SUPABASE &&
      /^https:\/\/.+\.supabase\.co\/?$/.test(URL_SUPABASE) &&
      CLAVE_PUBLICA &&
      CLAVE_PUBLICA.length > 20,
  );
}

export function obtenerSupabase(): SupabaseClient {
  if (!supabaseConfigurado() || !URL_SUPABASE || !CLAVE_PUBLICA) {
    throw new Error(
      "Falta configurar Supabase. Revisa el archivo .env y reinicia Expo.",
    );
  }

  cliente ??= createClient(URL_SUPABASE, CLAVE_PUBLICA, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });

  return cliente;
}
