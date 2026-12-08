import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Link } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { AuthField } from "@/components/AuthField";
import { AuthShell } from "@/components/AuthShell";
import { Colores } from "@/constants/colores";
import { useSession } from "@/context/SessionContext";
import { obtenerPerfilAnterior } from "@/db/auth";
import { validarRegistro } from "@/security/credentials";

export default function RegistroScreen() {
  const db = useSQLiteContext();
  const { signUp } = useSession();
  const [nombre, setNombre] = useState("");
  const [correo, setCorreo] = useState("");
  const [barrio, setBarrio] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [confirmacion, setConfirmacion] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [avisoPerfil, setAvisoPerfil] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  useEffect(() => {
    let active = true;
    const cargarPerfilAnterior = async () => {
      try {
        const anterior = await obtenerPerfilAnterior(db);
        if (active) {
          setNombre((actual) => actual || anterior.nombre);
          setBarrio((actual) => actual || anterior.barrio);
          setCorreo((actual) => actual || anterior.correo);
        }
      } catch {
        if (active) {
          setAvisoPerfil(
            "No pudimos cargar el perfil anterior. Completa tus datos manualmente.",
          );
        }
      }
    };
    void cargarPerfilAnterior();
    return () => {
      active = false;
    };
  }, [db]);

  const registrar = async () => {
    const problema = validarRegistro({
      nombre,
      correo,
      contrasena,
      confirmacion,
    });
    if (problema) {
      setError(problema);
      return;
    }

    setError(null);
    setCargando(true);
    try {
      await signUp({ nombre, correo, barrio, contrasena, confirmacion });
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo crear la cuenta. Inténtalo de nuevo.",
      );
    } finally {
      setCargando(false);
    }
  };

  const reglas = [
    { texto: "Al menos 8 caracteres", valido: contrasena.length >= 8 },
    { texto: "Incluye una letra", valido: /[A-Za-z]/.test(contrasena) },
    { texto: "Incluye un número", valido: /\d/.test(contrasena) },
    {
      texto: "Las contraseñas coinciden",
      valido: confirmacion.length > 0 && confirmacion === contrasena,
    },
  ];

  return (
    <AuthShell
      descripcion="Crea tu cuenta para que tus reportes estén asociados a ti."
      etiqueta="ÚNETE A LA COMUNIDAD"
      titulo="Una cuenta más verde"
    >
      <Text style={styles.tituloTarjeta}>Crear cuenta</Text>
      <Text style={styles.subtituloTarjeta}>
        Tus reportes quedarán asociados a tu usuario.
      </Text>

      {avisoPerfil && <Text style={styles.avisoPerfil}>{avisoPerfil}</Text>}

      <View style={styles.formulario}>
        <AuthField
          autoCapitalize="words"
          autoComplete="name"
          label="Nombre"
          onChangeText={setNombre}
          placeholder="Tu nombre"
          value={nombre}
        />
        <AuthField
          autoComplete="email"
          keyboardType="email-address"
          label="Correo"
          onChangeText={setCorreo}
          placeholder="nombre@correo.com"
          value={correo}
        />
        <AuthField
          autoCapitalize="words"
          label="Barrio (opcional)"
          onChangeText={setBarrio}
          placeholder="Tu barrio"
          value={barrio}
        />
        <AuthField
          autoComplete="new-password"
          label="Contraseña"
          onChangeText={setContrasena}
          placeholder="Crea una contraseña"
          secure
          value={contrasena}
        />
        <AuthField
          autoComplete="new-password"
          label="Repite la contraseña"
          onChangeText={setConfirmacion}
          onSubmitEditing={() => void registrar()}
          placeholder="Escríbela de nuevo"
          returnKeyType="go"
          secure
          value={confirmacion}
        />
      </View>

      <View style={styles.reglas}>
        {reglas.map((regla) => (
          <Text
            key={regla.texto}
            style={[styles.regla, regla.valido && styles.reglaValida]}
          >
            {regla.valido ? "✓" : "○"} {regla.texto}
          </Text>
        ))}
      </View>

      {error && (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      )}

      <Pressable
        accessibilityRole="button"
        disabled={cargando}
        onPress={() => void registrar()}
        style={({ pressed }) => [
          styles.boton,
          pressed && styles.presionado,
          cargando && styles.deshabilitado,
        ]}
      >
        {cargando ? (
          <ActivityIndicator color={Colores.primario} />
        ) : (
          <Text style={styles.textoBoton}>Crear cuenta segura  →</Text>
        )}
      </Pressable>

      <Text style={styles.aviso}>
        El correo se guarda en minúsculas. Si ya está registrado, inicia sesión
        con esa cuenta.
      </Text>

      <View style={styles.registro}>
        <Text style={styles.textoRegistro}>¿Ya tienes cuenta? </Text>
        <Link asChild href="./login">
          <Pressable accessibilityRole="link">
            <Text style={styles.enlace}>Inicia sesión</Text>
          </Pressable>
        </Link>
      </View>
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  tituloTarjeta: { color: Colores.primario, fontSize: 21, fontWeight: "900" },
  subtituloTarjeta: { color: Colores.textoSuave, fontSize: 12, marginTop: 4 },
  avisoPerfil: {
    backgroundColor: "#FFF7DF",
    borderRadius: 10,
    color: "#795E1D",
    fontSize: 11,
    lineHeight: 16,
    marginTop: 12,
    padding: 10,
  },
  formulario: { marginTop: 16 },
  reglas: {
    backgroundColor: "#F3FBF7",
    borderRadius: 12,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 13,
    padding: 11,
  },
  regla: { color: "#819892", fontSize: 10, width: "47%" },
  reglaValida: { color: Colores.exito, fontWeight: "800" },
  boton: {
    alignItems: "center",
    backgroundColor: "#70DED5",
    borderColor: "#A6EEE1",
    borderRadius: 14,
    borderWidth: 1,
    elevation: 3,
    justifyContent: "center",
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
    marginTop: 12,
    textAlign: "center",
  },
  registro: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 16,
  },
  textoRegistro: { color: Colores.textoSuave, fontSize: 12 },
  enlace: { color: Colores.primario, fontSize: 12, fontWeight: "900" },
});
