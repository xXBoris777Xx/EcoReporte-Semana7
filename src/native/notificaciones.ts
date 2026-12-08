import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";

export type ResultadoNotificacion = {
  enviada: boolean;
  mensaje?: string;
};

if (Platform.OS !== "web") {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

export async function notificarReporteGuardado(
  tituloReporte: string,
  pendientes: number,
): Promise<ResultadoNotificacion> {
  if (Platform.OS === "web") {
    return {
      enviada: false,
      mensaje: "Las notificaciones locales se prueban desde Expo Go en el teléfono.",
    };
  }

  try {
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("reportes", {
        name: "Reportes ambientales",
        importance: AndroidImportance.DEFAULT,
      });
    }

    const permisoActual = await Notifications.getPermissionsAsync();
    const permiso = permisoActual.granted
      ? permisoActual
      : permisoActual.canAskAgain
        ? await Notifications.requestPermissionsAsync()
        : permisoActual;

    if (!permiso.granted) {
      return {
        enviada: false,
        mensaje: permiso.canAskAgain
          ? "El reporte se guardó. Si quieres recibir avisos, permite las notificaciones."
          : "El reporte se guardó. Activa las notificaciones de EcoReporte en Ajustes para recibir avisos.",
      };
    }

    await Notifications.scheduleNotificationAsync({
      content: {
        title: "Reporte ambiental guardado",
        body: `“${tituloReporte}”. Tienes ${pendientes} ${
          pendientes === 1 ? "reporte pendiente" : "reportes pendientes"
        }.`,
        data: { screen: "reportes" },
        ...(Platform.OS === "android" ? { channelId: "reportes" } : {}),
      },
      trigger: null,
    });

    return { enviada: true };
  } catch (causa) {
    return {
      enviada: false,
      mensaje:
        causa instanceof Error
          ? `El reporte se guardó, pero falló la notificación: ${causa.message}`
          : "El reporte se guardó, pero no se pudo mostrar la notificación.",
    };
  }
}
