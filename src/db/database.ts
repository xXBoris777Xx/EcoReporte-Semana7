import type { SQLiteDatabase } from "expo-sqlite";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  CLAVE_PERFIL_LEGADO,
  parsearPerfilGuardado,
} from "@/storage/perfil";

const VERSION_BD = 2;

export async function migrarBaseDeDatos(db: SQLiteDatabase): Promise<void> {
  await db.execAsync("PRAGMA foreign_keys = ON;");
  const fila = await db.getFirstAsync<{ user_version: number }>(
    "PRAGMA user_version",
  );
  let versionActual = fila?.user_version ?? 0;

  if (versionActual >= VERSION_BD) {
    return;
  }

  if (versionActual < 1) {
    await db.execAsync(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS reportes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        titulo TEXT NOT NULL,
        categoria TEXT NOT NULL,
        barrio TEXT NOT NULL DEFAULT '',
        resuelto INTEGER NOT NULL DEFAULT 0,
        creado_en TEXT NOT NULL
      );
    `);
    await db.execAsync("PRAGMA user_version = 1;");
    versionActual = 1;
  }

  if (versionActual < 2) {
    const perfilAnterior = await AsyncStorage.getItem(CLAVE_PERFIL_LEGADO);
    const perfil =
      perfilAnterior !== null
      ? parsearPerfilGuardado(perfilAnterior)
      : null;

    await db.withTransactionAsync(async () => {
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS perfiles (
          id INTEGER PRIMARY KEY CHECK (id = 1),
          nombre TEXT NOT NULL,
          barrio TEXT NOT NULL DEFAULT '',
          correo TEXT NOT NULL DEFAULT ''
        );
      `);
      await db.execAsync(
        "ALTER TABLE reportes ADD COLUMN perfil_id INTEGER REFERENCES perfiles(id) ON DELETE SET NULL",
      );

      if (perfil) {
        await db.runAsync(
          "INSERT OR IGNORE INTO perfiles (id, nombre, barrio, correo) VALUES (1, ?, ?, ?)",
          perfil.nombre.trim(),
          perfil.barrio.trim(),
          perfil.correo.trim(),
        );
      }

      await db.execAsync(`PRAGMA user_version = ${VERSION_BD};`);
    });

    if (perfilAnterior !== null) {
      await AsyncStorage.removeItem(CLAVE_PERFIL_LEGADO);
    }
  }
}
