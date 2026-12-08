import { useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Colores } from "@/constants/colores";
import {
  elegirDeGaleria,
  tomarFoto,
  type ResultadoFoto,
} from "@/native/camara";
import {
  formatearCoordenadas,
  obtenerUbicacion,
  type UbicacionReporte,
} from "@/native/ubicacion";

type Props = {
  fotoUri: string | null;
  ubicacion: UbicacionReporte | null;
  onFotoChange: (uri: string | null) => void;
  onUbicacionChange: (ubicacion: UbicacionReporte | null) => void;
};

type Accion = "camara" | "galeria" | "gps" | null;

export function FotoYUbicacion({
  fotoUri,
  ubicacion,
  onFotoChange,
  onUbicacionChange,
}: Props) {
  const [accion, setAccion] = useState<Accion>(null);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const adjuntarFoto = async (
    tipo: Exclude<Accion, "gps" | null>,
    seleccionar: () => Promise<ResultadoFoto>,
  ) => {
    setAccion(tipo);
    setError(null);
    setAviso(null);
    try {
      const resultado = await seleccionar();
      if (resultado && "error" in resultado) {
        setError(resultado.error);
      } else if (resultado) {
        onFotoChange(resultado.uri);
      }
    } catch (causa) {
      setError(
        causa instanceof Error
          ? causa.message
          : "No se pudo adjuntar la foto. El reporte puede guardarse sin imagen.",
      );
    } finally {
      setAccion(null);
    }
  };

  const adjuntarUbicacion = async () => {
    setAccion("gps");
    setError(null);
    setAviso(null);
    try {
      const resultado = await obtenerUbicacion();
      if ("error" in resultado) {
        setError(resultado.error);
      } else {
        onUbicacionChange(resultado.ubicacion);
        setAviso(resultado.aviso ?? null);
      }
    } finally {
      setAccion(null);
    }
  };

  return (
    <View style={styles.contenedor}>
      <Text style={styles.titulo}>Evidencia del problema</Text>
      <Text style={styles.descripcion}>
        Puedes añadir una foto y marcar el lugar. El reporte también se guarda
        si omites estos datos o deniegas un permiso.
      </Text>

      <View style={styles.accionesFoto}>
        <AccionBoton
          etiqueta="Tomar foto"
          icono="📷"
          cargando={accion === "camara"}
          deshabilitado={accion !== null}
          onPress={() => void adjuntarFoto("camara", tomarFoto)}
        />
        <AccionBoton
          etiqueta="Galería"
          icono="🖼️"
          cargando={accion === "galeria"}
          deshabilitado={accion !== null}
          onPress={() => void adjuntarFoto("galeria", elegirDeGaleria)}
        />
      </View>

      {fotoUri && (
        <View style={styles.previsualizacion}>
          <Image
            accessibilityLabel="Vista previa de la foto del reporte"
            resizeMode="cover"
            source={{ uri: fotoUri }}
            style={styles.foto}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Quitar foto"
            disabled={accion !== null}
            onPress={() => onFotoChange(null)}
            style={styles.botonQuitar}
          >
            <Text style={styles.textoQuitar}>Quitar foto</Text>
          </Pressable>
        </View>
      )}

      <View style={styles.separador} />
      <View style={styles.encabezadoGps}>
        <View style={styles.textosGps}>
          <Text style={styles.titulo}>Ubicación del problema</Text>
          <Text style={styles.descripcionGps}>
            Solo se consulta cuando pulsas el botón.
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          disabled={accion !== null}
          onPress={() => void adjuntarUbicacion()}
          style={({ pressed }) => [
            styles.botonGps,
            pressed && styles.presionado,
            accion !== null && styles.deshabilitado,
          ]}
        >
          {accion === "gps" ? (
            <ActivityIndicator color={Colores.primario} size="small" />
          ) : (
            <Text style={styles.textoGps}>📍 Obtener GPS</Text>
          )}
        </Pressable>
      </View>

      {ubicacion && (
        <View style={styles.ubicacion}>
          <Text style={styles.textoCoordenadas}>
            {formatearCoordenadas(ubicacion)}
          </Text>
          {ubicacion.barrio && (
            <Text style={styles.textoBarrio}>
              Barrio aproximado: {ubicacion.barrio}
            </Text>
          )}
          <Pressable
            accessibilityRole="button"
            onPress={() => onUbicacionChange(null)}
            style={styles.botonQuitarUbicacion}
          >
            <Text style={styles.textoQuitarUbicacion}>Quitar ubicación</Text>
          </Pressable>
        </View>
      )}

      {error && (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      )}
      {aviso && <Text style={styles.aviso}>{aviso}</Text>}
    </View>
  );
}

function AccionBoton({
  etiqueta,
  icono,
  cargando,
  deshabilitado,
  onPress,
}: {
  etiqueta: string;
  icono: string;
  cargando: boolean;
  deshabilitado: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={deshabilitado}
      onPress={onPress}
      style={({ pressed }) => [
        styles.botonFoto,
        pressed && styles.presionado,
        deshabilitado && styles.deshabilitado,
      ]}
    >
      {cargando ? (
        <ActivityIndicator color={Colores.primario} size="small" />
      ) : (
        <Text style={styles.textoBotonFoto}>
          {icono} {etiqueta}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    backgroundColor: "#F4FBF8",
    borderColor: Colores.borde,
    borderRadius: 13,
    borderWidth: 1,
    marginTop: 16,
    padding: 13,
  },
  titulo: { color: Colores.primario, fontSize: 13, fontWeight: "900" },
  descripcion: {
    color: Colores.textoSuave,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 4,
  },
  accionesFoto: { flexDirection: "row", gap: 9, marginTop: 11 },
  botonFoto: {
    alignItems: "center",
    backgroundColor: Colores.tarjeta,
    borderColor: Colores.borde,
    borderRadius: 10,
    borderWidth: 1,
    flex: 1,
    justifyContent: "center",
    minHeight: 43,
    paddingHorizontal: 6,
  },
  textoBotonFoto: { color: Colores.primario, fontSize: 11, fontWeight: "800" },
  presionado: { opacity: 0.75 },
  deshabilitado: { opacity: 0.55 },
  previsualizacion: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: 11,
    marginTop: 11,
  },
  foto: { backgroundColor: Colores.borde, borderRadius: 9, height: 74, width: 90 },
  botonQuitar: { paddingHorizontal: 7, paddingVertical: 8 },
  textoQuitar: { color: Colores.error, fontSize: 11, fontWeight: "800" },
  separador: { backgroundColor: Colores.borde, height: 1, marginVertical: 13 },
  encabezadoGps: { alignItems: "center", flexDirection: "row", gap: 8 },
  textosGps: { flex: 1 },
  descripcionGps: { color: Colores.textoSuave, fontSize: 10, marginTop: 3 },
  botonGps: {
    alignItems: "center",
    backgroundColor: "#DDF5EE",
    borderRadius: 10,
    justifyContent: "center",
    minHeight: 40,
    paddingHorizontal: 10,
  },
  textoGps: { color: Colores.primario, fontSize: 10, fontWeight: "900" },
  ubicacion: {
    backgroundColor: Colores.tarjeta,
    borderColor: Colores.borde,
    borderRadius: 9,
    borderWidth: 1,
    marginTop: 9,
    padding: 10,
  },
  textoCoordenadas: { color: Colores.primario, fontSize: 12, fontWeight: "800" },
  textoBarrio: { color: Colores.textoSuave, fontSize: 11, marginTop: 4 },
  botonQuitarUbicacion: { alignSelf: "flex-start", marginTop: 6 },
  textoQuitarUbicacion: { color: Colores.error, fontSize: 10, fontWeight: "700" },
  error: {
    backgroundColor: "#FFF0EF",
    borderRadius: 9,
    color: Colores.error,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 10,
    padding: 9,
  },
  aviso: {
    backgroundColor: "#FFF7DF",
    borderRadius: 9,
    color: "#795E1D",
    fontSize: 11,
    lineHeight: 16,
    marginTop: 10,
    padding: 9,
  },
});
