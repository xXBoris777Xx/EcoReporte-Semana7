import { Directory, File, Paths } from "expo-file-system";
import * as ImagePicker from "expo-image-picker";
import { Platform } from "react-native";

export type ResultadoFoto =
  | { uri: string }
  | { error: string }
  | null;

const CARPETA_FOTOS = new Directory(Paths.document, "reportes");
const EXTENSIONES_PERMITIDAS = new Set([
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".heic",
]);

export async function tomarFoto(): Promise<ResultadoFoto> {
  const permiso = await ImagePicker.requestCameraPermissionsAsync();
  if (!permiso.granted) {
    return {
      error: permiso.canAskAgain
        ? "Sin permiso de cámara. Puedes continuar el reporte sin foto."
        : "Permite el acceso a la cámara desde los ajustes del teléfono o continúa sin foto.",
    };
  }

  return seleccionarFoto(() =>
    ImagePicker.launchCameraAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.6,
    }),
  );
}

export async function elegirDeGaleria(): Promise<ResultadoFoto> {
  const permiso = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permiso.granted) {
    return {
      error: permiso.canAskAgain
        ? "Sin permiso para acceder a las fotos. Puedes continuar el reporte sin imagen."
        : "Permite el acceso a las fotos desde los ajustes del teléfono o continúa sin imagen.",
    };
  }

  return seleccionarFoto(() =>
    ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.6,
    }),
  );
}

async function seleccionarFoto(
  abrirSelector: () => ReturnType<typeof ImagePicker.launchCameraAsync>,
): Promise<ResultadoFoto> {
  try {
    const resultado = await abrirSelector();
    if (resultado.canceled) {
      return null;
    }

    const uri = resultado.assets[0]?.uri;
    if (!uri) {
      return { error: "No se recibió una imagen. Inténtalo otra vez." };
    }
    return { uri };
  } catch (causa) {
    return {
      error:
        causa instanceof Error
          ? `No se pudo abrir la cámara o galería: ${causa.message}`
          : "No se pudo abrir la cámara o galería.",
    };
  }
}

export async function guardarFotoPermanente(
  uriTemporal: string,
): Promise<string> {
  if (Platform.OS === "web") {
    throw new Error("Guardar fotos está disponible en la aplicación móvil.");
  }

  if (!CARPETA_FOTOS.exists) {
    CARPETA_FOTOS.create({ intermediates: true, idempotent: true });
  }

  const origen = new File(uriTemporal);
  if (!origen.exists) {
    throw new Error("La foto seleccionada ya no está disponible.");
  }

  const extension = EXTENSIONES_PERMITIDAS.has(origen.extension.toLowerCase())
    ? origen.extension.toLowerCase()
    : ".jpg";
  const nombre = `reporte-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 9)}${extension}`;
  const destino = new File(CARPETA_FOTOS, nombre);

  try {
    await origen.copy(destino);
  } catch (causa) {
    if (destino.exists) {
      destino.delete();
    }
    throw causa;
  }

  if (!destino.exists) {
    throw new Error("No se pudo guardar la foto en el teléfono.");
  }
  return destino.uri;
}

export async function borrarFotoPermanente(uri: string): Promise<void> {
  if (Platform.OS === "web") {
    return;
  }

  const prefijoCarpeta = CARPETA_FOTOS.uri.endsWith("/")
    ? CARPETA_FOTOS.uri
    : `${CARPETA_FOTOS.uri}/`;
  if (!uri.startsWith(prefijoCarpeta)) {
    throw new Error("La foto no pertenece a la carpeta de reportes de la app.");
  }

  const archivo = new File(uri);
  if (archivo.exists) {
    archivo.delete();
  }
}
