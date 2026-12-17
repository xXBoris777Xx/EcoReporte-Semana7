import { StyleSheet, Text, View } from "react-native";
import MapView, { Marker } from "react-native-maps";
import { Colores } from "@/constants/colores";
import type { Reporte } from "@/db/reportes";
import type { ReportePublico } from "@/services/reportesNube";

export const REGION_CUENCA = {
  latitude: -2.9001,
  longitude: -79.0059,
  latitudeDelta: 0.08,
  longitudeDelta: 0.08,
};

type Props = {
  reportes: Reporte[];
  comunidad: ReportePublico[];
};

export function MapaReportes({ reportes, comunidad }: Props) {
  const publicados = comunidad.filter(
    (publico) =>
      publico.latitud !== null &&
      publico.longitud !== null &&
      !reportes.some((local) => local.remoto_id === publico.id),
  );

  return (
    <View style={styles.contenedor}>
      <MapView
        initialRegion={REGION_CUENCA}
        style={styles.mapa}
        showsUserLocation
      >
        {reportes
          .filter(
            (reporte) =>
              reporte.latitud !== null && reporte.longitud !== null,
          )
          .map((reporte) => (
            <Marker
              key={`local-${reporte.id}`}
              coordinate={{
                latitude: reporte.latitud!,
                longitude: reporte.longitud!,
              }}
              description={reporte.barrio || "Sin barrio"}
              pinColor={Colores.acento}
              title={reporte.titulo}
            />
          ))}
        {publicados.map((reporte) => (
          <Marker
            key={`comunidad-${reporte.id}`}
            coordinate={{
              latitude: reporte.latitud!,
              longitude: reporte.longitud!,
            }}
            description={reporte.barrio}
            pinColor="#4A70D8"
            title={reporte.titulo}
          />
        ))}
      </MapView>
      <View style={styles.leyenda}>
        <Text style={styles.textoLeyenda}>● Tus reportes</Text>
        <Text style={styles.textoLeyenda}>● Comunidad</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    borderColor: Colores.borde,
    borderRadius: 16,
    borderWidth: 1,
    height: 430,
    overflow: "hidden",
  },
  mapa: { flex: 1 },
  leyenda: {
    backgroundColor: Colores.tarjeta,
    flexDirection: "row",
    gap: 18,
    justifyContent: "center",
    paddingVertical: 9,
  },
  textoLeyenda: { color: Colores.texto, fontSize: 12, fontWeight: "700" },
});
