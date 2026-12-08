import * as Crypto from "expo-crypto";

const RONDAS_HASH = 1000;

export function normalizarCorreo(correo: string): string {
  return correo.trim().toLowerCase();
}

export function validarCorreo(correo: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizarCorreo(correo));
}

export function validarContrasena(contrasena: string): string | null {
  if (contrasena.length < 8) {
    return "La contraseña debe tener al menos 8 caracteres.";
  }
  if (contrasena.length > 72) {
    return "La contraseña no puede superar 72 caracteres.";
  }
  if (!/[A-Za-z]/.test(contrasena)) {
    return "La contraseña debe incluir al menos una letra.";
  }
  if (!/\d/.test(contrasena)) {
    return "La contraseña debe incluir al menos un número.";
  }
  return null;
}

export function validarRegistro(datos: {
  nombre: string;
  correo: string;
  contrasena: string;
  confirmacion: string;
}): string | null {
  if (datos.nombre.trim().length < 3) {
    return "El nombre debe tener al menos 3 caracteres.";
  }
  if (datos.nombre.trim().length > 80) {
    return "El nombre no puede superar 80 caracteres.";
  }
  if (!validarCorreo(datos.correo)) {
    return "Escribe un correo válido, por ejemplo nombre@dominio.com.";
  }
  const errorContrasena = validarContrasena(datos.contrasena);
  if (errorContrasena) {
    return errorContrasena;
  }
  if (datos.confirmacion !== datos.contrasena) {
    return "Las contraseñas no coinciden.";
  }
  return null;
}

export async function generarSal(): Promise<string> {
  return bytesAHex(await Crypto.getRandomBytesAsync(16));
}

export async function derivarHashContrasena(
  contrasena: string,
  sal: string,
): Promise<string> {
  let hash = `${sal}:${contrasena}`;
  for (let ronda = 0; ronda < RONDAS_HASH; ronda += 1) {
    hash = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      `${sal}:${ronda}:${hash}`,
    );
  }
  return hash;
}

export async function generarTokenSesion(): Promise<string> {
  return bytesAHex(await Crypto.getRandomBytesAsync(32));
}

export async function hashTokenSesion(token: string): Promise<string> {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, token);
}

export function compararHash(a: string, b: string): boolean {
  const longitud = Math.max(a.length, b.length);
  let diferencia = a.length ^ b.length;
  for (let indice = 0; indice < longitud; indice += 1) {
    diferencia |= (a.charCodeAt(indice) || 0) ^ (b.charCodeAt(indice) || 0);
  }
  return diferencia === 0;
}

function bytesAHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}
