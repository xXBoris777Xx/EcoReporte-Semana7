import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { MapaReportes } from "@/components/MapaReportes";
import { Colores } from "@/constants/colores";
import { useSession } from "@/context/SessionContext";
import { listarReportes, type Reporte } from "@/db/reportes";
import {
  listarReportesPublicos,
  type ReportePublico,
} from "@/services/reportesNube";
import { supabaseConfigurado } from "@/services/supabase";

export default function MapaScreen() {
  const db = useSQLiteContext();
  const { user } = useSession();
  const [reportes, setReportes] = useState<Reporte[]>([]);
  const [comunidad, setComunidad] = useState<ReportePublico[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    if (!user) {
      setError("Debes iniciar sesión para ver el mapa.");
      setCargando(false);
      return;
    }

    setCargando(true);
    setError(null);
    try {
      const locales = await listarReportes(db, user.id);
      setReportes(locales);

      if (supabaseConfigurado()) {
        try {
          setComunidad(await listarReportesPublicos());
        } catch (causa) {
          setComunidad([]);
          setError(
            causa instanceof Error
              ? `Se muestran tus reportes locales: ${causa.message}`
              : "Se muestran tus reportes locales; no se pudo cargar la comunidad.",
          );
        }
      } else {
        setComunidad([]);
        setError(
          "Falta configurar Supabase. Se muestran solo tus reportes locales.",
        );
      }
    } catch (causa) {
      setError(
        causa instanceof Error
          ? causa.message
          : "No se pudo cargar el mapa.",
      );
    } finally {
      setCargando(false);
    }
  }, [db, user]);

  useFocusEffect(
    useCallback(() => {
      void cargar();
    }, [cargar]),
  );

  return (
    <SafeAreaView edges={["top", "left", "right"]} style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.contenido}>
        <Text style={styles.titulo}>Mapa de reportes</Text>
        <Text style={styles.subtitulo}>
          Tus reportes aparecen en verde y los publicados por la comunidad en
          azul.
        </Text>

        {cargando ? (
          <View style={styles.cargando}>
            <ActivityIndicator color={Colores.primario} size="large" />
            <Text style={styles.textoCargando}>Cargando mapa…</Text>
          </View>
        ) : (
          <>
            {error && (
              <Text accessibilityRole="alert" style={styles.error}>
                {error}
              </Text>
            )}
            <MapaReportes reportes={reportes} comunidad={comunidad} />
            <Pressable
              accessibilityRole="button"
              onPress={() => void cargar()}
              style={({ pressed }) => [
                styles.boton,
                pressed && styles.presionado,
              ]}
            >
              <Text style={styles.textoBoton}>Actualizar mapa</Text>
            </Pressable>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: Colores.fondo, flex: 1 },
  contenido: { padding: 18, paddingBottom: 30 },
  titulo: { color: Colores.primario, fontSize: 26, fontWeight: "800" },
  subtitulo: {
    color: Colores.textoSuave,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 18,
    marginTop: 5,
  },
  cargando: { alignItems: "center", paddingVertical: 60 },
  textoCargando: { color: Colores.textoSuave, marginTop: 12 },
  error: {
    backgroundColor: "#FFF0EF",
    borderRadius: 9,
    color: Colores.error,
    fontSize: 13,
    marginBottom: 12,
    padding: 12,
  },
  boton: {
    alignItems: "center",
    backgroundColor: Colores.primario,
    borderRadius: 10,
    justifyContent: "center",
    marginTop: 14,
    minHeight: 46,
  },
  textoBoton: { color: Colores.blanco, fontSize: 14, fontWeight: "700" },
  presionado: { opacity: 0.75 },
});
