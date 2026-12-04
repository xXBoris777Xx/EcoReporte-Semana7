import { Tabs } from "expo-router/js-tabs";
import { SQLiteProvider } from "expo-sqlite";
import { Text } from "react-native";
import { Colores } from "@/constants/colores";
import { migrarBaseDeDatos } from "@/db/database";

export default function RootLayout() {
  return (
    <SQLiteProvider databaseName="ecoreporte.db" onInit={migrarBaseDeDatos}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: Colores.primario,
          tabBarInactiveTintColor: Colores.textoSuave,
          tabBarStyle: {
            backgroundColor: Colores.tarjeta,
            borderTopColor: Colores.borde,
            height: 64,
            paddingBottom: 8,
            paddingTop: 6,
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: "Reportes",
            tabBarIcon: ({ color }) => <Text style={{ color }}>📋</Text>,
          }}
        />
        <Tabs.Screen
          name="perfil"
          options={{
            title: "Perfil",
            tabBarIcon: ({ color }) => <Text style={{ color }}>👤</Text>,
          }}
        />
        <Tabs.Screen name="reporte/[id]" options={{ href: null }} />
      </Tabs>
    </SQLiteProvider>
  );
}
