import type { ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Colores } from "@/constants/colores";

export function AuthShell({
  etiqueta,
  titulo,
  descripcion,
  children,
}: {
  etiqueta: string;
  titulo: string;
  descripcion: string;
  children: ReactNode;
}) {
  return (
    <SafeAreaView style={styles.safeArea}>
      <LinearGradient
        colors={["#DDF9F0", "#E6FAF8", "#D8EFF9"]}
        end={{ x: 1, y: 1 }}
        start={{ x: 0, y: 0 }}
        style={StyleSheet.absoluteFill}
      />
      <View pointerEvents="none" style={styles.orbeGrande} />
      <View pointerEvents="none" style={styles.orbePequeno} />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.teclado}
      >
        <ScrollView
          contentContainerStyle={styles.contenido}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.marca}>
            <View style={styles.logoExterior}>
              <View style={styles.logoInterior}>
                <Text style={styles.logo}>🌱</Text>
              </View>
            </View>
            <View>
              <Text style={styles.nombreMarca}>EcoReporte</Text>
              <Text style={styles.ciudad}>CUENCA · COMUNIDAD VIVA</Text>
            </View>
          </View>

          <View style={styles.hero}>
            <View style={styles.etiquetaPill}>
              <View style={styles.puntoVerde} />
              <Text style={styles.textoPill}>{etiqueta}</Text>
            </View>
            <Text style={styles.titulo}>{titulo}</Text>
            <Text style={styles.descripcion}>{descripcion}</Text>
          </View>

          <View style={styles.tarjeta}>{children}</View>

          <View style={styles.pie}>
            <Text style={styles.pieIconos}>☁️  ·  🌿  ·  💧</Text>
            <Text style={styles.pieTexto}>Pequeñas acciones, barrios más verdes.</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: "#DDF9F0", flex: 1 },
  teclado: { flex: 1 },
  contenido: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 28,
  },
  orbeGrande: {
    backgroundColor: "rgba(110, 221, 193, 0.23)",
    borderRadius: 180,
    height: 360,
    position: "absolute",
    right: -170,
    top: 100,
    width: 360,
  },
  orbePequeno: {
    backgroundColor: "rgba(255,255,255,0.46)",
    borderColor: "rgba(255,255,255,0.72)",
    borderRadius: 80,
    borderWidth: 2,
    height: 150,
    left: -72,
    position: "absolute",
    top: 320,
    width: 150,
  },
  marca: { alignItems: "center", flexDirection: "row", gap: 12, marginBottom: 28 },
  logoExterior: {
    alignItems: "center",
    backgroundColor: "rgba(49, 200, 197, 0.2)",
    borderColor: "rgba(255,255,255,0.9)",
    borderRadius: 28,
    borderWidth: 2,
    height: 58,
    justifyContent: "center",
    width: 58,
  },
  logoInterior: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    height: 42,
    justifyContent: "center",
    width: 42,
  },
  logo: { fontSize: 24 },
  nombreMarca: { color: Colores.primario, fontSize: 19, fontWeight: "900" },
  ciudad: {
    color: Colores.textoSuave,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.4,
    marginTop: 3,
  },
  hero: { marginBottom: 20 },
  etiquetaPill: {
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: "rgba(255,255,255,0.76)",
    borderColor: "rgba(255,255,255,0.9)",
    borderRadius: 20,
    borderWidth: 1,
    flexDirection: "row",
    gap: 7,
    marginBottom: 12,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  puntoVerde: {
    backgroundColor: "#39B987",
    borderRadius: 5,
    height: 8,
    width: 8,
  },
  textoPill: {
    color: Colores.primario,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
  },
  titulo: { color: Colores.primario, fontSize: 30, fontWeight: "900" },
  descripcion: {
    color: Colores.textoSuave,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 6,
    maxWidth: 330,
  },
  tarjeta: {
    backgroundColor: "rgba(255,255,255,0.92)",
    borderColor: "rgba(255,255,255,0.95)",
    borderRadius: 26,
    borderWidth: 1,
    elevation: 8,
    padding: 21,
    shadowColor: Colores.sombra,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 22,
  },
  pie: { alignItems: "center", marginTop: 23 },
  pieIconos: { fontSize: 15 },
  pieTexto: { color: Colores.textoSuave, fontSize: 11, marginTop: 5 },
});
