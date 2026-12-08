import type { SQLiteDatabase } from "expo-sqlite";
import {
  compararHash,
  derivarHashContrasena,
  generarSal,
  generarTokenSesion,
  hashTokenSesion,
  normalizarCorreo,
  validarRegistro,
} from "@/security/credentials";
import {
  borrarTokenSesion,
  guardarTokenSesion,
  leerTokenSesion,
} from "@/security/sessionToken";

const DIAS_SESION = 7;
const MAX_INTENTOS = 3;
const BLOQUEO_MS = 30_000;
const SAL_DUMMY = "ecoreporte-dummy-salt-no-cuenta";

export type Usuario = {
  id: number;
  nombre: string;
  correo: string;
  barrio: string;
};

type UsuarioCredenciales = Usuario & {
  password_salt: string;
  password_hash: string;
};

type SesionUsuario = Usuario & {
  expira_en: string;
};

type IntentosLogin = {
  intentos: number;
  bloqueado_hasta: string | null;
};

export class ErrorAutenticacion extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ErrorAutenticacion";
  }
}

export async function obtenerPerfilAnterior(
  db: SQLiteDatabase,
): Promise<{ nombre: string; barrio: string; correo: string }> {
  const usuarioExistente = await db.getFirstAsync<{ id: number }>(
    "SELECT id FROM usuarios LIMIT 1",
  );
  if (usuarioExistente) {
    return { nombre: "", barrio: "", correo: "" };
  }

  const perfil = await db.getFirstAsync<{
    nombre: string;
    barrio: string;
    correo: string;
  }>("SELECT nombre, barrio, correo FROM perfiles WHERE id = 1");
  return perfil ?? { nombre: "", barrio: "", correo: "" };
}

export async function restaurarSesion(
  db: SQLiteDatabase,
): Promise<Usuario | null> {
  const token = await leerTokenSesion();
  if (!token) {
    return null;
  }

  const tokenHash = await hashTokenSesion(token);
  const sesion = await db.getFirstAsync<SesionUsuario>(
    `SELECT u.id, u.nombre, u.correo, u.barrio, s.expira_en
     FROM sesiones s
     JOIN usuarios u ON u.id = s.usuario_id
     WHERE s.token_hash = ?`,
    tokenHash,
  );

  if (!sesion || Date.parse(sesion.expira_en) <= Date.now()) {
    await db.runAsync("DELETE FROM sesiones WHERE token_hash = ?", tokenHash);
    await borrarTokenSesion();
    return null;
  }

  return {
    id: sesion.id,
    nombre: sesion.nombre,
    correo: sesion.correo,
    barrio: sesion.barrio,
  };
}

export async function crearCuenta(
  db: SQLiteDatabase,
  datos: {
    nombre: string;
    correo: string;
    barrio: string;
    contrasena: string;
    confirmacion: string;
  },
): Promise<Usuario> {
  const error = validarRegistro(datos);
  if (error) {
    throw new ErrorAutenticacion(error);
  }

  const correo = normalizarCorreo(datos.correo);
  const repetido = await db.getFirstAsync<{ id: number }>(
    "SELECT id FROM usuarios WHERE correo = ? COLLATE NOCASE",
    correo,
  );
  if (repetido) {
    throw new ErrorAutenticacion("Ya existe una cuenta con ese correo.");
  }

  const sal = await generarSal();
  const hash = await derivarHashContrasena(datos.contrasena, sal);

  let nuevoUsuarioId: number | null = null;
  try {
    await db.withTransactionAsync(async () => {
      const conteo = await db.getFirstAsync<{ total: number }>(
        "SELECT COUNT(*) AS total FROM usuarios",
      );
      const insertado = await db.runAsync(
        `INSERT INTO usuarios
          (nombre, correo, barrio, password_salt, password_hash, creado_en)
         VALUES (?, ?, ?, ?, ?, ?)`,
        datos.nombre.trim(),
        correo,
        datos.barrio.trim(),
        sal,
        hash,
        new Date().toISOString(),
      );

      if ((conteo?.total ?? 0) === 0) {
        await db.runAsync(
          "UPDATE reportes SET usuario_id = ? WHERE usuario_id IS NULL",
          insertado.lastInsertRowId,
        );
      }

      nuevoUsuarioId = insertado.lastInsertRowId;
    });
  } catch (causa) {
    if (
      causa instanceof Error &&
      causa.message.toLowerCase().includes("unique constraint")
    ) {
      throw new ErrorAutenticacion("Ya existe una cuenta con ese correo.");
    }
    throw causa;
  }

  if (nuevoUsuarioId === null) {
    throw new Error("No se pudo crear la cuenta.");
  }
  const usuario: Usuario = {
    id: nuevoUsuarioId,
    nombre: datos.nombre.trim(),
    correo,
    barrio: datos.barrio.trim(),
  };
  await crearSesion(db, usuario.id);
  return usuario;
}

export async function iniciarSesion(
  db: SQLiteDatabase,
  correoIngresado: string,
  contrasena: string,
): Promise<Usuario> {
  const correo = normalizarCorreo(correoIngresado);
  if (!correo) {
    throw new ErrorAutenticacion("Correo o contraseña incorrectos.");
  }
  const intento = await db.getFirstAsync<IntentosLogin>(
    "SELECT intentos, bloqueado_hasta FROM intentos_login WHERE correo = ?",
    correo,
  );

  if (intento?.bloqueado_hasta) {
    const restante = Date.parse(intento.bloqueado_hasta) - Date.now();
    if (restante > 0) {
      throw new ErrorAutenticacion(
        `Demasiados intentos. Espera ${Math.ceil(restante / 1000)} segundos.`,
      );
    }
    await db.runAsync("DELETE FROM intentos_login WHERE correo = ?", correo);
  }

  const usuario = await db.getFirstAsync<UsuarioCredenciales>(
    `SELECT id, nombre, correo, barrio, password_salt, password_hash
     FROM usuarios WHERE correo = ? COLLATE NOCASE`,
    correo,
  );
  const hashIngresado = await derivarHashContrasena(
    contrasena,
    usuario?.password_salt ?? SAL_DUMMY,
  );
  const credencialesValidas =
    usuario !== null &&
    compararHash(hashIngresado, usuario.password_hash);

  if (!credencialesValidas) {
    await registrarIntentoFallido(db, correo, intento?.intentos ?? 0);
    throw new ErrorAutenticacion("Correo o contraseña incorrectos.");
  }

  await db.runAsync("DELETE FROM intentos_login WHERE correo = ?", correo);
  const { id, nombre, barrio } = usuario;
  const usuarioSeguro = { id, nombre, correo, barrio };
  await crearSesion(db, usuario.id);
  return usuarioSeguro;
}

export async function cerrarSesion(
  db: SQLiteDatabase,
  usuarioId: number,
): Promise<void> {
  const token = await leerTokenSesion();
  if (token) {
    const tokenHash = await hashTokenSesion(token);
    await db.runAsync(
      "DELETE FROM sesiones WHERE token_hash = ? AND usuario_id = ?",
      tokenHash,
      usuarioId,
    );
  }
  await borrarTokenSesion();
}

export async function actualizarPerfilUsuario(
  db: SQLiteDatabase,
  usuarioId: number,
  datos: Pick<Usuario, "nombre" | "barrio">,
): Promise<Usuario> {
  if (datos.nombre.trim().length < 3) {
    throw new ErrorAutenticacion("El nombre debe tener al menos 3 caracteres.");
  }
  if (datos.nombre.trim().length > 80) {
    throw new ErrorAutenticacion("El nombre no puede superar 80 caracteres.");
  }

  const resultado = await db.runAsync(
    "UPDATE usuarios SET nombre = ?, barrio = ? WHERE id = ?",
    datos.nombre.trim(),
    datos.barrio.trim(),
    usuarioId,
  );
  if (resultado.changes !== 1) {
    throw new Error("No se encontró la cuenta activa para actualizar.");
  }

  const usuario = await db.getFirstAsync<Usuario>(
    "SELECT id, nombre, correo, barrio FROM usuarios WHERE id = ?",
    usuarioId,
  );
  if (!usuario) {
    throw new Error("No se pudo volver a cargar la cuenta actualizada.");
  }
  return usuario;
}

async function registrarIntentoFallido(
  db: SQLiteDatabase,
  correo: string,
  intentosPrevios: number,
): Promise<void> {
  const intentos = intentosPrevios + 1;
  if (intentos >= MAX_INTENTOS) {
    const bloqueadoHasta = new Date(Date.now() + BLOQUEO_MS).toISOString();
    await db.runAsync(
      `INSERT INTO intentos_login (correo, intentos, bloqueado_hasta)
       VALUES (?, 0, ?)
       ON CONFLICT(correo) DO UPDATE SET intentos = 0,
         bloqueado_hasta = excluded.bloqueado_hasta`,
      correo,
      bloqueadoHasta,
    );
    throw new ErrorAutenticacion(
      "Demasiados intentos. Espera 30 segundos.",
    );
  }

  await db.runAsync(
    `INSERT INTO intentos_login (correo, intentos, bloqueado_hasta)
     VALUES (?, ?, NULL)
     ON CONFLICT(correo) DO UPDATE SET intentos = excluded.intentos,
       bloqueado_hasta = NULL`,
    correo,
    intentos,
  );
}

async function crearSesion(db: SQLiteDatabase, usuarioId: number): Promise<void> {
  const token = await generarTokenSesion();
  const tokenHash = await hashTokenSesion(token);
  const expiraEn = new Date(
    Date.now() + DIAS_SESION * 24 * 60 * 60 * 1000,
  ).toISOString();

  await db.runAsync("DELETE FROM sesiones WHERE expira_en <= ?", new Date().toISOString());
  await db.runAsync(
    "INSERT INTO sesiones (token_hash, usuario_id, creado_en, expira_en) VALUES (?, ?, ?, ?)",
    tokenHash,
    usuarioId,
    new Date().toISOString(),
    expiraEn,
  );

  try {
    await guardarTokenSesion(token);
  } catch (causa) {
    await db.runAsync("DELETE FROM sesiones WHERE token_hash = ?", tokenHash);
    throw causa;
  }
}
