import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Colores } from "@/constants/colores";
import { useSession } from "@/context/SessionContext";

export default function PerfilScreen() {
  const { user, updateProfile, signOut } = useSession();
  const [nombre, setNombre] = useState(user?.nombre ?? "");
  const [barrio, setBarrio] = useState(user?.barrio ?? "");
  const [error, setError] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [cerrando, setCerrando] = useState(false);

  const guardar = async () => {
    setError(null);
    setMensaje(null);
    setGuardando(true);
    try {
      await updateProfile({ nombre, barrio });
      setMensaje("Los cambios de tu perfil se guardaron en este teléfono.");
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "No se pudo guardar el perfil.",
      );
    } finally {
      setGuardando(false);
    }
  };

  const salir = async () => {
    setError(null);
    setCerrando(true);
    try {
      await signOut();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "No se pudo cerrar la sesión.",
      );
    } finally {
      setCerrando(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.contenido}>
        <View style={styles.encabezado}>
          <View style={styles.avatar}>
            <Text style={styles.iconoAvatar}>🌿</Text>
          </View>
          <View style={styles.datosEncabezado}>
            <Text style={styles.titulo}>Mi perfil</Text>
            <Text style={styles.subtitulo}>Tu espacio en EcoReporte</Text>
          </View>
        </View>

        <View style={styles.tarjeta}>
          <Text style={styles.tituloTarjeta}>Información personal</Text>
          <Text style={styles.descripcion}>
            Este nombre y barrio se usan en tus nuevos reportes.
          </Text>

          <Campo
            etiqueta="Nombre"
            valor={nombre}
            onChangeText={(valor) => {
              setNombre(valor);
              setMensaje(null);
            }}
            placeholder="Tu nombre"
          />
          <Campo
            etiqueta="Barrio"
            valor={barrio}
            onChangeText={(valor) => {
              setBarrio(valor);
              setMensaje(null);
            }}
            placeholder="Tu barrio o comunidad"
          />

          <Text style={styles.etiqueta}>Correo electrónico</Text>
          <View style={styles.correo}>
            <Text style={styles.textoCorreo}>{user?.correo ?? ""}</Text>
            <Text style={styles.soloLectura}>CORREO DE CUENTA</Text>
          </View>
          <Text style={styles.notaCorreo}>
            El correo no se puede cambiar en esta versión.
          </Text>

          {error && (
            <Text accessibilityRole="alert" style={styles.error}>
              {error}
            </Text>
          )}
          {mensaje && <Text style={styles.mensaje}>{mensaje}</Text>}

          <Pressable
            accessibilityRole="button"
            disabled={guardando}
            onPress={() => void guardar()}
            style={({ pressed }) => [
              styles.botonGuardar,
              pressed && styles.presionado,
              guardando && styles.deshabilitado,
            ]}
          >
            {guardando ? (
              <ActivityIndicator color={Colores.primario} />
            ) : (
              <Text style={styles.textoBoton}>Guardar cambios</Text>
            )}
          </Pressable>
        </View>

        <View style={styles.seguridad}>
          <Text style={styles.iconoSeguridad}>🔒</Text>
          <View style={styles.contenidoSeguridad}>
            <Text style={styles.tituloSeguridad}>Tu cuenta en este dispositivo</Text>
            <Text style={styles.textoSeguridad}>
              Los datos se guardan localmente. Cerrar sesión elimina el acceso
              guardado en este teléfono.
            </Text>
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          disabled={cerrando}
          onPress={() => void salir()}
          style={({ pressed }) => [
            styles.botonSalir,
            pressed && styles.presionado,
            cerrando && styles.deshabilitado,
          ]}
        >
          {cerrando ? (
            <ActivityIndicator color={Colores.error} />
          ) : (
            <Text style={styles.textoSalir}>Cerrar sesión</Text>
          )}
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function Campo({
  etiqueta,
  valor,
  onChangeText,
  placeholder,
}: {
  etiqueta: string;
  valor: string;
  onChangeText: (valor: string) => void;
  placeholder: string;
}) {
  return (
    <View style={styles.grupoCampo}>
      <Text style={styles.etiqueta}>{etiqueta}</Text>
      <TextInput
        accessibilityLabel={etiqueta}
        autoCapitalize="words"
        autoCorrect={false}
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
  contenido: { padding: 20, paddingBottom: 36 },
  encabezado: { alignItems: "center", flexDirection: "row", marginBottom: 20 },
  avatar: {
    alignItems: "center",
    backgroundColor: "#CFF3E4",
    borderColor: "#FFFFFF",
    borderRadius: 28,
    borderWidth: 3,
    height: 56,
    justifyContent: "center",
    width: 56,
  },
  iconoAvatar: { fontSize: 25 },
  datosEncabezado: { marginLeft: 12 },
  titulo: { color: Colores.primario, fontSize: 27, fontWeight: "900" },
  subtitulo: { color: Colores.textoSuave, fontSize: 13, marginTop: 2 },
  tarjeta: {
    backgroundColor: Colores.tarjeta,
    borderColor: Colores.borde,
    borderRadius: 19,
    borderWidth: 1,
    padding: 18,
  },
  tituloTarjeta: { color: Colores.primario, fontSize: 18, fontWeight: "900" },
  descripcion: {
    color: Colores.textoSuave,
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 18,
    marginTop: 5,
  },
  grupoCampo: { marginBottom: 15 },
  etiqueta: {
    color: Colores.texto,
    fontSize: 12,
    fontWeight: "800",
    marginBottom: 7,
  },
  input: {
    backgroundColor: "#F4FBF8",
    borderColor: Colores.borde,
    borderRadius: 11,
    borderWidth: 1,
    color: Colores.texto,
    fontSize: 14,
    minHeight: 48,
    paddingHorizontal: 12,
  },
  correo: {
    backgroundColor: "#F4FBF8",
    borderColor: Colores.borde,
    borderRadius: 11,
    borderWidth: 1,
    minHeight: 49,
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  textoCorreo: { color: Colores.texto, fontSize: 14 },
  soloLectura: {
    color: Colores.exito,
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 0.8,
    marginTop: 4,
  },
  notaCorreo: { color: Colores.textoSuave, fontSize: 10, marginTop: 5 },
  error: {
    backgroundColor: "#FFF0EF",
    borderRadius: 10,
    color: Colores.error,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 14,
    padding: 11,
  },
  mensaje: { color: Colores.exito, fontSize: 12, marginTop: 14 },
  botonGuardar: {
    alignItems: "center",
    backgroundColor: Colores.acento,
    borderRadius: 12,
    justifyContent: "center",
    marginTop: 17,
    minHeight: 49,
  },
  textoBoton: { color: Colores.primario, fontSize: 14, fontWeight: "900" },
  presionado: { opacity: 0.78 },
  deshabilitado: { opacity: 0.55 },
  seguridad: {
    alignItems: "flex-start",
    backgroundColor: "#E8F7F1",
    borderColor: "#D1EBDF",
    borderRadius: 15,
    borderWidth: 1,
    flexDirection: "row",
    gap: 10,
    marginTop: 16,
    padding: 14,
  },
  iconoSeguridad: { fontSize: 18 },
  contenidoSeguridad: { flex: 1 },
  tituloSeguridad: { color: Colores.primario, fontSize: 12, fontWeight: "900" },
  textoSeguridad: {
    color: Colores.textoSuave,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 4,
  },
  botonSalir: {
    alignItems: "center",
    backgroundColor: Colores.tarjeta,
    borderColor: "#F0C8C5",
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: "center",
    marginTop: 18,
    minHeight: 47,
  },
  textoSalir: { color: Colores.error, fontSize: 13, fontWeight: "900" },
});
