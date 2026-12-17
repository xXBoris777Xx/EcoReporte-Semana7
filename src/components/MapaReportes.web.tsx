import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { Colores } from "@/constants/colores";
import type { Reporte } from "@/db/reportes";
import type { ReportePublico } from "@/services/reportesNube";

type Props = {
  reportes: Reporte[];
  comunidad: ReportePublico[];
};

export function MapaReportes({ reportes, comunidad }: Props) {
  const puntos = [
    ...reportes
      .filter(
        (reporte) =>
          reporte.latitud !== null && reporte.longitud !== null,
      )
      .map((reporte) => ({
        clave: `local-${reporte.id}`,
        titulo: reporte.titulo,
        latitud: reporte.latitud!,
        longitud: reporte.longitud!,
        origen: "Tu reporte",
      })),
    ...comunidad
      .filter(
        (publico) =>
          publico.latitud !== null &&
          publico.longitud !== null &&
          !reportes.some((local) => local.remoto_id === publico.id),
      )
      .map((reporte) => ({
        clave: `comunidad-${reporte.id}`,
        titulo: reporte.titulo,
        latitud: reporte.latitud!,
        longitud: reporte.longitud!,
        origen: "Comunidad",
      })),
  ];

  return (
    <View style={styles.contenedor}>
      <Text style={styles.aviso}>
        El mapa nativo se muestra en Android e iOS. En navegador puedes abrir
        cada ubicación en OpenStreetMap.
      </Text>
      {puntos.map((punto) => (
        <Pressable
          key={punto.clave}
          onPress={() =>
            void Linking.openURL(
              `https://www.openstreetmap.org/?mlat=${punto.latitud}&mlon=${punto.longitud}#map=16/${punto.latitud}/${punto.longitud}`,
            )
          }
          style={styles.punto}
        >
          <Text style={styles.origen}>{punto.origen}</Text>
          <Text style={styles.titulo}>{punto.titulo}</Text>
          <Text style={styles.coordenadas}>
            {punto.latitud.toFixed(5)}, {punto.longitud.toFixed(5)}
          </Text>
        </Pressable>
      ))}
      {puntos.length === 0 && (
        <Text style={styles.vacio}>Todavía no hay ubicaciones para mostrar.</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    backgroundColor: Colores.tarjeta,
    borderColor: Colores.borde,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
  },
  aviso: { color: Colores.textoSuave, fontSize: 13, lineHeight: 19 },
  punto: {
    borderTopColor: Colores.borde,
    borderTopWidth: 1,
    paddingVertical: 12,
  },
  origen: { color: Colores.primario, fontSize: 11, fontWeight: "800" },
  titulo: { color: Colores.texto, fontSize: 15, fontWeight: "700", marginTop: 3 },
  coordenadas: { color: Colores.textoSuave, fontSize: 12, marginTop: 3 },
  vacio: { color: Colores.textoSuave, paddingVertical: 22, textAlign: "center" },
});
