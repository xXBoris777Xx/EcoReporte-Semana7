import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

const CLAVE_TOKEN = "ecoreporte_session_token";
let tokenWeb: string | null = null;

export async function leerTokenSesion(): Promise<string | null> {
  if (Platform.OS === "web") {
    return tokenWeb;
  }
  return SecureStore.getItemAsync(CLAVE_TOKEN);
}

export async function guardarTokenSesion(token: string): Promise<void> {
  if (Platform.OS === "web") {
    tokenWeb = token;
    return;
  }
  await SecureStore.setItemAsync(CLAVE_TOKEN, token);
}

export async function borrarTokenSesion(): Promise<void> {
  if (Platform.OS === "web") {
    tokenWeb = null;
    return;
  }
  await SecureStore.deleteItemAsync(CLAVE_TOKEN);
}
