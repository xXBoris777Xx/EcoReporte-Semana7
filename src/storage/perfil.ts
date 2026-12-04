import AsyncStorage from "@react-native-async-storage/async-storage";

const CLAVE_PERFIL = "@ecoreporte/perfil";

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

export async function guardarPerfil(perfil: Perfil): Promise<void> {
  await AsyncStorage.setItem(
    CLAVE_PERFIL,
    JSON.stringify({
      nombre: perfil.nombre.trim(),
      barrio: perfil.barrio.trim(),
      correo: perfil.correo.trim(),
    }),
  );
}

export async function obtenerPerfil(): Promise<Perfil> {
  const texto = await AsyncStorage.getItem(CLAVE_PERFIL);
  if (texto === null) {
    return PERFIL_VACIO;
  }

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

export async function borrarPerfil(): Promise<void> {
  await AsyncStorage.removeItem(CLAVE_PERFIL);
}
