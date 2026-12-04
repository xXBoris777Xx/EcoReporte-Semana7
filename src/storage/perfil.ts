import type { SQLiteDatabase } from "expo-sqlite";

export const CLAVE_PERFIL_LEGADO = "@ecoreporte/perfil";

export type Perfil = {
  nombre: string;
  barrio: string;
  correo: string;
};

export const PERFIL_VACIO: Perfil = { nombre: "", barrio: "", correo: "" };

export function validarPerfil(perfil: Perfil): string | null {
  if (perfil.nombre.trim().length < 3) {
    return "El nombre debe tener al menos 3 caracteres.";
  }
  if (
    perfil.correo.trim() !== "" &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(perfil.correo.trim())
  ) {
    return "El correo no tiene un formato válido.";
  }
  return null;
}

export function parsearPerfilGuardado(texto: string): Perfil {
  let perfil: unknown;
  try {
    perfil = JSON.parse(texto);
  } catch {
    throw new Error("Los datos guardados del perfil están dañados.");
  }

  if (
    typeof perfil !== "object" ||
    perfil === null ||
    !("nombre" in perfil) ||
    !("barrio" in perfil) ||
    !("correo" in perfil) ||
    typeof perfil.nombre !== "string" ||
    typeof perfil.barrio !== "string" ||
    typeof perfil.correo !== "string"
  ) {
    throw new Error("Los datos guardados del perfil tienen un formato inválido.");
  }

  return {
    nombre: perfil.nombre,
    barrio: perfil.barrio,
    correo: perfil.correo,
  };
}

export async function guardarPerfil(
  db: SQLiteDatabase,
  perfil: Perfil,
): Promise<void> {
  await db.runAsync(
    `INSERT INTO perfiles (id, nombre, barrio, correo)
     VALUES (1, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       nombre = excluded.nombre,
       barrio = excluded.barrio,
       correo = excluded.correo`,
    perfil.nombre.trim(),
    perfil.barrio.trim(),
    perfil.correo.trim(),
  );
}

export async function obtenerPerfil(db: SQLiteDatabase): Promise<Perfil> {
  const perfil = await db.getFirstAsync<Perfil>(
    "SELECT nombre, barrio, correo FROM perfiles WHERE id = 1",
  );
  return perfil ?? PERFIL_VACIO;
}

export async function borrarPerfil(db: SQLiteDatabase): Promise<void> {
  await db.runAsync("DELETE FROM perfiles WHERE id = 1");
}
