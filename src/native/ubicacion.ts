import * as Location from "expo-location";

export type UbicacionReporte = {
  latitud: number;
  longitud: number;
  barrio: string | null;
};

export type ResultadoUbicacion =
  | { ubicacion: UbicacionReporte; aviso?: string }
  | { error: string };

export async function obtenerUbicacion(): Promise<ResultadoUbicacion> {
  try {
    const permisoActual = await Location.getForegroundPermissionsAsync();
    const permiso = permisoActual.granted
      ? permisoActual
      : permisoActual.canAskAgain
        ? await Location.requestForegroundPermissionsAsync()
        : permisoActual;

    if (!permiso.granted) {
      return {
        error: permiso.canAskAgain
          ? "Sin permiso de ubicación. El reporte se puede guardar sin GPS."
          : "Activa la ubicación para EcoReporte en Ajustes o guarda el reporte sin GPS.",
      };
    }

    const posicion = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    const { latitude, longitude } = posicion.coords;

    try {
      const direcciones = await Location.reverseGeocodeAsync({
        latitude,
        longitude,
      });
      const direccion = direcciones[0];
      return {
        ubicacion: {
          latitud: latitude,
          longitud: longitude,
          barrio:
            direccion?.district ??
            direccion?.subregion ??
            direccion?.city ??
            null,
        },
      };
    } catch {
      return {
        ubicacion: { latitud: latitude, longitud: longitude, barrio: null },
        aviso:
          "Se obtuvo el GPS, pero no se pudo sugerir el barrio. Se guardarán las coordenadas.",
      };
    }
  } catch (causa) {
    return {
      error:
        causa instanceof Error
          ? `No se pudo leer el GPS: ${causa.message}`
          : "No se pudo leer el GPS. Verifica que la ubicación del teléfono esté activada.",
    };
  }
}

export function formatearCoordenadas(ubicacion: UbicacionReporte): string {
  return `${ubicacion.latitud.toFixed(5)}, ${ubicacion.longitud.toFixed(5)}`;
}
