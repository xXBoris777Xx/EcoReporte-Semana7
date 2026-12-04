import { useCallback, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { Colores } from "@/constants/colores";
import {
  borrarPerfil,
  guardarPerfil,
  obtenerPerfil,
  PERFIL_VACIO,
  type Perfil,
  validarPerfil,
} from "@/storage/perfil";

export default function PerfilScreen() {
  const db = useSQLiteContext();
  const [perfil, setPerfil] = useState<Perfil>(PERFIL_VACIO);
  const [error, setError] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const [confirmarBorrado, setConfirmarBorrado] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let activa = true;

      const cargar = async () => {
        try {
          const datos = await obtenerPerfil(db);
          if (activa) {
            setPerfil(datos);
            setError(null);
          }
        } catch (causa) {
          if (activa) {
            setError(
              causa instanceof Error
                ? causa.message
                : "No se pudo cargar el perfil.",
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
    }, [db]),
  );

  const cambiarCampo = (campo: keyof Perfil, valor: string) => {
    setPerfil((actual) => ({ ...actual, [campo]: valor }));
    setMensaje(null);
  };

  const guardar = async () => {
    const problema = validarPerfil(perfil);
    if (problema) {
      setError(problema);
      setMensaje(null);
      return;
    }

    setError(null);
    try {
      await guardarPerfil(db, perfil);
      setPerfil({
        nombre: perfil.nombre.trim(),
        barrio: perfil.barrio.trim(),
        correo: perfil.correo.trim(),
      });
      setMensaje("Perfil guardado en este teléfono.");
    } catch (causa) {
      setError(
        causa instanceof Error ? causa.message : "No se pudo guardar el perfil.",
      );
    }
  };

  const eliminarPerfil = async () => {
    setError(null);
    try {
      await borrarPerfil(db);
      setPerfil(PERFIL_VACIO);
      setMensaje("Se eliminó el perfil guardado.");
      setConfirmarBorrado(false);
    } catch (causa) {
      setError(
        causa instanceof Error ? causa.message : "No se pudo borrar el perfil.",
      );
    }
  };

  return (
    <SafeAreaView edges={["top", "left", "right"]} style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.teclado}
      >
        <ScrollView
          contentContainerStyle={styles.contenido}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.titulo}>Mi perfil</Text>
          <Text style={styles.subtitulo}>
            Tu barrio se agregará automáticamente a cada reporte.
          </Text>

          <View style={styles.tarjeta}>
            <Campo
              etiqueta="Nombre"
              valor={perfil.nombre}
              onChangeText={(valor) => cambiarCampo("nombre", valor)}
              placeholder="Tu nombre"
              autoCapitalize="words"
            />
            <Campo
              etiqueta="Barrio"
              valor={perfil.barrio}
              onChangeText={(valor) => cambiarCampo("barrio", valor)}
              placeholder="Tu barrio o comunidad"
              autoCapitalize="words"
            />
            <Campo
              etiqueta="Correo (opcional)"
              valor={perfil.correo}
              onChangeText={(valor) => cambiarCampo("correo", valor)}
              placeholder="nombre@correo.com"
              keyboardType="email-address"
              autoCapitalize="none"
            />

            {error && (
              <Text accessibilityRole="alert" style={styles.error}>
                {error}
              </Text>
            )}
            {mensaje && <Text style={styles.mensaje}>{mensaje}</Text>}

            <Pressable
              accessibilityRole="button"
              disabled={cargando}
              onPress={() => void guardar()}
              style={({ pressed }) => [
                styles.botonGuardar,
                pressed && styles.presionado,
                cargando && styles.deshabilitado,
              ]}
            >
              <Text style={styles.textoBotonGuardar}>Guardar perfil</Text>
            </Pressable>
          </View>

          {confirmarBorrado ? (
            <View style={styles.confirmacion}>
              <Text style={styles.textoConfirmacion}>
                ¿Borrar el perfil guardado en este teléfono?
              </Text>
              <View style={styles.accionesConfirmacion}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setConfirmarBorrado(false)}
                  style={styles.botonCancelar}
                >
                  <Text style={styles.textoCancelar}>Cancelar</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void eliminarPerfil()}
                  style={styles.botonBorrar}
                >
                  <Text style={styles.textoBorrar}>Sí, borrar</Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <Pressable
              accessibilityRole="button"
              onPress={() => setConfirmarBorrado(true)}
              style={styles.botonBorrarPerfil}
            >
              <Text style={styles.textoBorrarPerfil}>Borrar perfil</Text>
            </Pressable>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Campo({
  etiqueta,
  valor,
  onChangeText,
  placeholder,
  autoCapitalize,
  keyboardType,
}: {
  etiqueta: string;
  valor: string;
  onChangeText: (valor: string) => void;
  placeholder: string;
  autoCapitalize: "none" | "words";
  keyboardType?: "email-address";
}) {
  return (
    <View style={styles.grupoCampo}>
      <Text style={styles.etiqueta}>{etiqueta}</Text>
      <TextInput
        autoCapitalize={autoCapitalize}
        autoCorrect={false}
        keyboardType={keyboardType}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={Colores.textoSuave}
        style={styles.input}
        value={valor}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: Colores.fondo, flex: 1 },
  teclado: { flex: 1 },
  contenido: { padding: 20, paddingBottom: 36 },
  titulo: { color: Colores.primario, fontSize: 27, fontWeight: "800" },
  subtitulo: { color: Colores.textoSuave, fontSize: 14, lineHeight: 21, marginTop: 6 },
  tarjeta: {
    backgroundColor: Colores.tarjeta,
    borderColor: Colores.borde,
    borderRadius: 16,
    borderWidth: 1,
    marginTop: 22,
    padding: 18,
  },
  grupoCampo: { marginBottom: 17 },
  etiqueta: { color: Colores.texto, fontSize: 14, fontWeight: "700", marginBottom: 7 },
  input: {
    backgroundColor: Colores.fondo,
    borderColor: Colores.borde,
    borderRadius: 10,
    borderWidth: 1,
    color: Colores.texto,
    fontSize: 15,
    minHeight: 48,
    paddingHorizontal: 12,
  },
  botonGuardar: {
    alignItems: "center",
    backgroundColor: Colores.acento,
    borderRadius: 10,
    justifyContent: "center",
    marginTop: 4,
    minHeight: 48,
  },
  textoBotonGuardar: { color: Colores.primario, fontSize: 15, fontWeight: "800" },
  presionado: { opacity: 0.75 },
  deshabilitado: { opacity: 0.5 },
  error: {
    backgroundColor: "#FDECEC",
    borderRadius: 9,
    color: Colores.error,
    fontSize: 14,
    marginBottom: 12,
    padding: 12,
  },
  mensaje: { color: Colores.exito, fontSize: 14, marginBottom: 14 },
  botonBorrarPerfil: {
    alignItems: "center",
    alignSelf: "flex-start",
    borderColor: Colores.error,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 22,
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  textoBorrarPerfil: { color: Colores.error, fontWeight: "700" },
  confirmacion: {
    backgroundColor: Colores.tarjeta,
    borderColor: Colores.borde,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 22,
    padding: 16,
  },
  textoConfirmacion: { color: Colores.texto, fontSize: 14 },
  accionesConfirmacion: { flexDirection: "row", gap: 10, marginTop: 12 },
  botonCancelar: {
    alignItems: "center",
    borderColor: Colores.borde,
    borderRadius: 9,
    borderWidth: 1,
    flex: 1,
    justifyContent: "center",
    minHeight: 42,
  },
  textoCancelar: { color: Colores.textoSuave, fontWeight: "700" },
  botonBorrar: {
    alignItems: "center",
    backgroundColor: Colores.error,
    borderRadius: 9,
    flex: 1,
    justifyContent: "center",
    minHeight: 42,
  },
  textoBorrar: { color: Colores.blanco, fontWeight: "700" },
});
