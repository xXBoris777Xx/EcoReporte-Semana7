import { Platform } from "react-native";
import { isRunningInExpoGo } from "expo";

export type ResultadoNotificacion = {
  enviada: boolean;
  mensaje?: string;
};

export async function notificarReporteGuardado(
  tituloReporte: string,
  pendientes: number,
): Promise<ResultadoNotificacion> {
  if (Platform.OS === "web" || isRunningInExpoGo()) {
    return {
      enviada: false,
      mensaje:
        "Reporte guardado. Las notificaciones locales requieren una development build.",
    };
  }

  try {
    const Notifications = await import("expo-notifications");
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
      },
      trigger: null,
    });

    return { enviada: true };
  } catch {
    return {
      enviada: false,
      mensaje:
        "Reporte guardado. La notificación no está disponible en esta versión de Expo Go.",
    };
  }
}
