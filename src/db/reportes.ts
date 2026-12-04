import type { SQLiteDatabase } from "expo-sqlite";

export type Categoria = "basura" | "areas_verdes" | "agua" | "otro";

export const CATEGORIAS: { valor: Categoria; etiqueta: string; icono: string }[] =
  [
    { valor: "basura", etiqueta: "Basura", icono: "🗑️" },
    { valor: "areas_verdes", etiqueta: "Áreas verdes", icono: "🌳" },
    { valor: "agua", etiqueta: "Agua", icono: "💧" },
    { valor: "otro", etiqueta: "Otro", icono: "📍" },
  ];

export type Reporte = {
  id: number;
  titulo: string;
  categoria: Categoria;
  barrio: string;
  perfil_id: number | null;
  resuelto: number;
  creado_en: string;
};

export function validarReporte(
  titulo: string,
  categoria: Categoria | null,
): string | null {
  if (titulo.trim().length < 5) {
    return "El título debe tener al menos 5 caracteres.";
  }
  if (!categoria) {
    return "Elige una categoría para el reporte.";
  }
  return null;
}

export async function listarReportes(db: SQLiteDatabase): Promise<Reporte[]> {
  return db.getAllAsync<Reporte>(
    "SELECT id, titulo, categoria, barrio, perfil_id, resuelto, creado_en FROM reportes ORDER BY id DESC",
  );
}

export async function crearReporte(
  db: SQLiteDatabase,
  datos: Pick<Reporte, "titulo" | "categoria" | "barrio">,
): Promise<void> {
  await db.runAsync(
    `INSERT INTO reportes
      (titulo, categoria, barrio, resuelto, creado_en, perfil_id)
     VALUES (?, ?, ?, 0, ?, (SELECT id FROM perfiles WHERE id = 1))`,
    datos.titulo.trim(),
    datos.categoria,
    datos.barrio.trim(),
    new Date().toISOString(),
  );
}

export async function cambiarEstadoReporte(
  db: SQLiteDatabase,
  id: number,
  resuelto: boolean,
): Promise<void> {
  const resultado = await db.runAsync(
    "UPDATE reportes SET resuelto = ? WHERE id = ?",
    resuelto ? 1 : 0,
    id,
  );
  if (resultado.changes !== 1) {
    throw new Error("No se encontró el reporte que intentabas actualizar.");
  }
}

export async function borrarReporte(
  db: SQLiteDatabase,
  id: number,
): Promise<void> {
  const resultado = await db.runAsync("DELETE FROM reportes WHERE id = ?", id);
  if (resultado.changes !== 1) {
    throw new Error("No se encontró el reporte que intentabas eliminar.");
  }
}
