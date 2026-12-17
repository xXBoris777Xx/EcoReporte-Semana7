import type { SQLiteDatabase } from "expo-sqlite";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  CLAVE_PERFIL_LEGADO,
  parsearPerfilGuardado,
} from "@/storage/perfil";

const VERSION_BD = 5;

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

      await db.execAsync("PRAGMA user_version = 2;");
    });

    if (perfilAnterior !== null) {
      await AsyncStorage.removeItem(CLAVE_PERFIL_LEGADO);
    }
    versionActual = 2;
  }

  if (versionActual < 3) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS usuarios (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          nombre TEXT NOT NULL,
          correo TEXT NOT NULL COLLATE NOCASE UNIQUE,
          barrio TEXT NOT NULL DEFAULT '',
          password_salt TEXT NOT NULL,
          password_hash TEXT NOT NULL,
          creado_en TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS sesiones (
          token_hash TEXT PRIMARY KEY,
          usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
          creado_en TEXT NOT NULL,
          expira_en TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS intentos_login (
          correo TEXT PRIMARY KEY COLLATE NOCASE,
          intentos INTEGER NOT NULL DEFAULT 0,
          bloqueado_hasta TEXT
        );
      `);
      await db.execAsync(
        "ALTER TABLE reportes ADD COLUMN usuario_id INTEGER REFERENCES usuarios(id) ON DELETE CASCADE",
      );
      await db.execAsync(`
        CREATE INDEX IF NOT EXISTS idx_reportes_usuario_id
          ON reportes(usuario_id);
        CREATE INDEX IF NOT EXISTS idx_sesiones_usuario_id
          ON sesiones(usuario_id);
      `);
      await db.execAsync("PRAGMA user_version = 3;");
    });
    versionActual = 3;
  }

  if (versionActual < 4) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(`
        ALTER TABLE reportes ADD COLUMN foto_uri TEXT;
        ALTER TABLE reportes ADD COLUMN latitud REAL;
        ALTER TABLE reportes ADD COLUMN longitud REAL;
        PRAGMA user_version = 4;
      `);
    });
    versionActual = 4;
  }

  if (versionActual < 5) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(`
        ALTER TABLE reportes ADD COLUMN remoto_id INTEGER;
        CREATE INDEX IF NOT EXISTS idx_reportes_remoto_id
          ON reportes(remoto_id);
        PRAGMA user_version = ${VERSION_BD};
      `);
    });
  }
}
