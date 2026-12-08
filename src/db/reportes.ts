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
  usuario_id: number | null;
  foto_uri: string | null;
  latitud: number | null;
  longitud: number | null;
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

export async function listarReportes(
  db: SQLiteDatabase,
  usuarioId: number,
): Promise<Reporte[]> {
  return db.getAllAsync<Reporte>(
    `SELECT id, titulo, categoria, barrio, perfil_id, usuario_id,
            foto_uri, latitud, longitud, resuelto, creado_en
     FROM reportes WHERE usuario_id = ? ORDER BY id DESC`,
    usuarioId,
  );
}

export async function crearReporte(
  db: SQLiteDatabase,
  usuarioId: number,
  datos: Pick<
    Reporte,
    "titulo" | "categoria" | "barrio" | "foto_uri" | "latitud" | "longitud"
  >,
): Promise<void> {
  if (
    (datos.latitud !== null &&
      (!Number.isFinite(datos.latitud) || Math.abs(datos.latitud) > 90)) ||
    (datos.longitud !== null &&
      (!Number.isFinite(datos.longitud) || Math.abs(datos.longitud) > 180)) ||
    ((datos.latitud === null) !== (datos.longitud === null))
  ) {
    throw new Error("La ubicación del reporte no es válida.");
  }

  await db.runAsync(
    `INSERT INTO reportes
      (titulo, categoria, barrio, resuelto, creado_en, perfil_id, usuario_id,
       foto_uri, latitud, longitud)
     VALUES (?, ?, ?, 0, ?, NULL, ?, ?, ?, ?)`,
    datos.titulo.trim(),
    datos.categoria,
    datos.barrio.trim(),
    new Date().toISOString(),
    usuarioId,
    datos.foto_uri,
    datos.latitud,
    datos.longitud,
  );
}

export async function contarReportesPendientes(
  db: SQLiteDatabase,
  usuarioId: number,
): Promise<number> {
  const resultado = await db.getFirstAsync<{ total: number }>(
    "SELECT COUNT(*) AS total FROM reportes WHERE usuario_id = ? AND resuelto = 0",
    usuarioId,
  );
  return resultado?.total ?? 0;
}

export async function cambiarEstadoReporte(
  db: SQLiteDatabase,
  usuarioId: number,
  id: number,
  resuelto: boolean,
): Promise<void> {
  const resultado = await db.runAsync(
    "UPDATE reportes SET resuelto = ? WHERE id = ? AND usuario_id = ?",
    resuelto ? 1 : 0,
    id,
    usuarioId,
  );
  if (resultado.changes !== 1) {
    throw new Error("No se encontró el reporte que intentabas actualizar.");
  }
}

export async function borrarReporte(
  db: SQLiteDatabase,
  usuarioId: number,
  id: number,
): Promise<string | null> {
  const reporte = await db.getFirstAsync<{ foto_uri: string | null }>(
    "SELECT foto_uri FROM reportes WHERE id = ? AND usuario_id = ?",
    id,
    usuarioId,
  );
  if (!reporte) {
    throw new Error("No se encontró el reporte que intentabas eliminar.");
  }

  const resultado = await db.runAsync(
    "DELETE FROM reportes WHERE id = ? AND usuario_id = ?",
    id,
    usuarioId,
  );
  if (resultado.changes !== 1) {
    throw new Error("No se encontró el reporte que intentabas eliminar.");
  }
  return reporte.foto_uri;
}
