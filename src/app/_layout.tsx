import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Stack } from "expo-router";
import { SQLiteProvider } from "expo-sqlite";
import { SessionProvider, useSession } from "@/context/SessionContext";
import { Colores } from "@/constants/colores";
import { migrarBaseDeDatos } from "@/db/database";

export default function RootLayout() {
  return (
    <SQLiteProvider databaseName="ecoreporte.db" onInit={migrarBaseDeDatos}>
      <SessionProvider>
        <AppRouter />
      </SessionProvider>
    </SQLiteProvider>
  );
}

function AppRouter() {
  const { user, ready } = useSession();

  if (!ready) {
    return (
      <View style={styles.cargando}>
        <ActivityIndicator color={Colores.primario} size="large" />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!user}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={Boolean(user)}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="reporte/[id]" />
      </Stack.Protected>
    </Stack>
  );
}

const styles = StyleSheet.create({
  cargando: {
    alignItems: "center",
    backgroundColor: Colores.fondo,
    flex: 1,
    justifyContent: "center",
  },
});
