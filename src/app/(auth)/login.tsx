import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Link } from "expo-router";
import { AuthField } from "@/components/AuthField";
import { AuthShell } from "@/components/AuthShell";
import { Colores } from "@/constants/colores";
import { useSession } from "@/context/SessionContext";
import { validarCorreo } from "@/security/credentials";

export default function LoginScreen() {
  const { signIn, error: sessionError } = useSession();
  const [correo, setCorreo] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  const ingresar = async () => {
    if (!validarCorreo(correo)) {
      setError("Escribe un correo válido.");
      return;
    }
    if (!contrasena) {
      setError("Escribe tu contraseña.");
      return;
    }

    setError(null);
    setCargando(true);
    try {
      await signIn(correo, contrasena);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo iniciar sesión. Inténtalo de nuevo.",
      );
    } finally {
      setCargando(false);
    }
  };

  return (
    <AuthShell
      descripcion="Entra para cuidar tu barrio y seguir tus reportes ambientales."
      etiqueta="BIENVENIDO DE VUELTA"
      titulo="Qué bueno verte"
    >
      <Text style={styles.tituloTarjeta}>Iniciar sesión</Text>
      <Text style={styles.subtituloTarjeta}>
        Usa el correo y la contraseña de tu cuenta.
      </Text>

      <View style={styles.formulario}>
        <AuthField
          autoComplete="email"
          keyboardType="email-address"
          label="Correo electrónico"
          onChangeText={setCorreo}
          placeholder="nombre@correo.com"
          returnKeyType="next"
          value={correo}
        />
        <AuthField
          autoComplete="password"
          label="Contraseña"
          onChangeText={setContrasena}
          onSubmitEditing={() => void ingresar()}
          placeholder="Tu contraseña"
          returnKeyType="go"
          secure
          value={contrasena}
        />
      </View>

      {(error || sessionError) && (
        <Text accessibilityRole="alert" style={styles.error}>
          {error ?? sessionError}
        </Text>
      )}

      <Pressable
        accessibilityRole="button"
        disabled={cargando}
        onPress={() => void ingresar()}
        style={({ pressed }) => [
          styles.boton,
          pressed && styles.presionado,
          cargando && styles.deshabilitado,
        ]}
      >
        {cargando ? (
          <ActivityIndicator color={Colores.primario} />
        ) : (
          <Text style={styles.textoBoton}>Entrar a mi comunidad  →</Text>
        )}
      </Pressable>

      <Text style={styles.aviso}>
        Esta versión local no envía correos para recuperar contraseñas. Guarda
        bien tu clave.
      </Text>

      <View style={styles.registro}>
        <Text style={styles.textoRegistro}>¿Aún no tienes cuenta? </Text>
        <Link asChild href="./registro">
          <Pressable accessibilityRole="link">
            <Text style={styles.enlace}>Regístrate</Text>
          </Pressable>
        </Link>
      </View>
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  tituloTarjeta: { color: Colores.primario, fontSize: 21, fontWeight: "900" },
  subtituloTarjeta: { color: Colores.textoSuave, fontSize: 12, marginTop: 4 },
  formulario: { marginTop: 20 },
  boton: {
    alignItems: "center",
    backgroundColor: "#70DED5",
    borderColor: "#A6EEE1",
    borderRadius: 14,
    borderWidth: 1,
    elevation: 3,
    justifyContent: "center",
    marginTop: 6,
    minHeight: 51,
    shadowColor: "#48BCA8",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  textoBoton: { color: "#123D42", fontSize: 14, fontWeight: "900" },
  presionado: { opacity: 0.8, transform: [{ scale: 0.99 }] },
  deshabilitado: { opacity: 0.6 },
  error: {
    backgroundColor: "#FFF0EF",
    borderColor: "#F5D1CD",
    borderRadius: 11,
    borderWidth: 1,
    color: Colores.error,
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 10,
    padding: 11,
  },
  aviso: {
    color: Colores.textoSuave,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 13,
    textAlign: "center",
  },
  registro: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 19,
  },
  textoRegistro: { color: Colores.textoSuave, fontSize: 12 },
  enlace: { color: Colores.primario, fontSize: 12, fontWeight: "900" },
});
