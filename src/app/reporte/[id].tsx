import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { Colores } from "@/constants/colores";
import { useSession } from "@/context/SessionContext";
import { CATEGORIAS, type Reporte } from "@/db/reportes";

export default function ReporteDetalleScreen() {
  const db = useSQLiteContext();
  const { user } = useSession();
  const { id: parametroId } = useLocalSearchParams<{ id: string }>();
  const id = Number(parametroId);
  const [reporte, setReporte] = useState<Reporte | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);

  useFocusEffect(
    useCallback(() => {
      let activa = true;

      const cargar = async () => {
        if (!user) {
          setError("Debes iniciar sesión para ver este reporte.");
          setCargando(false);
          return;
        }
        if (!Number.isSafeInteger(id) || id < 1) {
          setError("El identificador del reporte no es válido.");
          setCargando(false);
          return;
        }

        try {
          const resultado = await db.getFirstAsync<Reporte>(
            `SELECT id, titulo, categoria, barrio, perfil_id, usuario_id,
                    foto_uri, latitud, longitud, remoto_id, resuelto, creado_en
             FROM reportes WHERE id = ? AND usuario_id = ?`,
            id,
            user.id,
          );
          if (activa) {
            setReporte(resultado);
            setError(null);
          }
        } catch (causa) {
          if (activa) {
            setError(
              causa instanceof Error
                ? causa.message
                : "No se pudo cargar el reporte.",
            );
          }
        } finally {
          if (activa) {
            setCargando(false);
          }
        }
      };

      void cargar();
      return () => {
        activa = false;
      };
    }, [db, id, user]),
  );

  const categoria = reporte
    ? CATEGORIAS.find((opcion) => opcion.valor === reporte.categoria)
    : undefined;

  return (
    <SafeAreaView edges={["top", "left", "right"]} style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.contenido}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.back()}
          style={styles.botonVolver}
        >
          <Text style={styles.textoVolver}>‹ Volver a reportes</Text>
        </Pressable>

        {cargando ? (
          <View style={styles.cargando}>
            <ActivityIndicator color={Colores.primario} size="large" />
          </View>
        ) : error ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
        ) : !reporte ? (
          <Text style={styles.vacio}>
            Este reporte ya no existe o fue eliminado.
          </Text>
        ) : (
          <View style={styles.tarjeta}>
            <Text style={styles.icono}>{categoria?.icono ?? "📍"}</Text>
            <Text style={styles.etiqueta}>
              {categoria?.etiqueta ?? "Otro"}
            </Text>
            <Text style={styles.titulo}>{reporte.titulo}</Text>
            {reporte.foto_uri && (
              <Image
                accessibilityLabel="Foto del problema ambiental"
                resizeMode="cover"
                source={{ uri: reporte.foto_uri }}
                style={styles.foto}
              />
            )}
            <View
              style={[
                styles.estado,
                reporte.resuelto === 1 && styles.estadoResuelto,
              ]}
            >
              <Text
                style={[
                  styles.textoEstado,
                  reporte.resuelto === 1 && styles.textoEstadoResuelto,
                ]}
              >
                {reporte.resuelto === 1 ? "Resuelto" : "Pendiente"}
              </Text>
            </View>
            <View style={styles.separador} />
            <Dato etiqueta="Barrio" valor={reporte.barrio || "Sin barrio"} />
            {reporte.latitud !== null && reporte.longitud !== null && (
              <Dato
                etiqueta="Ubicación (latitud, longitud)"
                valor={`${reporte.latitud.toFixed(5)}, ${reporte.longitud.toFixed(5)}`}
              />
            )}
            <Dato
              etiqueta="Fecha de creación"
              valor={new Date(reporte.creado_en).toLocaleString()}
            />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <View style={styles.dato}>
      <Text style={styles.etiquetaDato}>{etiqueta}</Text>
      <Text style={styles.valorDato}>{valor}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: Colores.fondo, flex: 1 },
  contenido: { flexGrow: 1, padding: 20 },
  botonVolver: { alignSelf: "flex-start", paddingVertical: 8 },
  textoVolver: { color: Colores.primario, fontSize: 15, fontWeight: "700" },
  cargando: { alignItems: "center", flex: 1, justifyContent: "center" },
  tarjeta: {
    backgroundColor: Colores.tarjeta,
    borderColor: Colores.borde,
    borderRadius: 18,
    borderWidth: 1,
    marginTop: 18,
    padding: 20,
  },
  icono: { fontSize: 38 },
  etiqueta: { color: Colores.textoSuave, fontSize: 14, marginTop: 8 },
  titulo: { color: Colores.primario, fontSize: 24, fontWeight: "800", marginTop: 6 },
  foto: {
    backgroundColor: Colores.borde,
    borderRadius: 13,
    height: 210,
    marginTop: 16,
    width: "100%",
  },
  estado: {
    alignSelf: "flex-start",
    backgroundColor: "#FFF4D6",
    borderRadius: 18,
    marginTop: 14,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  estadoResuelto: { backgroundColor: "#E5F6EC" },
  textoEstado: { color: "#8A5A00", fontSize: 13, fontWeight: "700" },
  textoEstadoResuelto: { color: Colores.exito },
  separador: { backgroundColor: Colores.borde, height: 1, marginVertical: 18 },
  dato: { marginBottom: 15 },
  etiquetaDato: { color: Colores.textoSuave, fontSize: 13 },
  valorDato: { color: Colores.texto, fontSize: 16, fontWeight: "600", marginTop: 4 },
  error: {
    backgroundColor: "#FDECEC",
    borderRadius: 9,
    color: Colores.error,
    marginTop: 20,
    padding: 12,
  },
  vacio: { color: Colores.textoSuave, fontSize: 15, marginTop: 24 },
});
