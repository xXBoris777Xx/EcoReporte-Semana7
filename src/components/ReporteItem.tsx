import { useState } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { Link, router } from "expo-router";
import { CATEGORIAS, type Reporte } from "@/db/reportes";
import { Colores } from "@/constants/colores";

type Props = {
  reporte: Reporte;
  onCambiarEstado: (reporte: Reporte) => void;
  onEliminar: (reporte: Reporte) => void;
  onPublicar: (reporte: Reporte) => void;
  publicando: boolean;
};

export function ReporteItem({
  reporte,
  onCambiarEstado,
  onEliminar,
  onPublicar,
  publicando,
}: Props) {
  const [confirmando, setConfirmando] = useState(false);
  const categoria = CATEGORIAS.find(
    (opcion) => opcion.valor === reporte.categoria,
  );

  return (
    <View style={styles.tarjeta}>
      <View style={styles.cabecera}>
        <Text style={styles.icono}>{categoria?.icono ?? "📍"}</Text>
        <View style={styles.contenido}>
          <Text
            style={[styles.titulo, reporte.resuelto === 1 && styles.resuelto]}
          >
            {reporte.titulo}
          </Text>
          <Text style={styles.detalle}>
            {categoria?.etiqueta ?? "Otro"} · {reporte.barrio || "Sin barrio"}
          </Text>
          <Text style={styles.fecha}>
            {new Date(reporte.creado_en).toLocaleDateString()}
          </Text>
          {reporte.latitud !== null && reporte.longitud !== null && (
            <Text style={styles.coordenadas}>
              📍 {reporte.latitud.toFixed(5)}, {reporte.longitud.toFixed(5)}
            </Text>
          )}
        </View>
        {reporte.foto_uri && (
          <Image
            accessibilityLabel="Foto adjunta al reporte"
            resizeMode="cover"
            source={{ uri: reporte.foto_uri }}
            style={styles.miniatura}
          />
        )}
      </View>

      <View style={styles.acciones}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            reporte.resuelto === 1
              ? "Marcar reporte como pendiente"
              : "Marcar reporte como resuelto"
          }
          onPress={() => onCambiarEstado(reporte)}
          style={({ pressed }) => [
            styles.boton,
            styles.botonEstado,
            pressed && styles.presionado,
          ]}
        >
          <Text style={styles.textoBotonEstado}>
            {reporte.resuelto === 1 ? "↶ Pendiente" : "✓ Resolver"}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Eliminar reporte"
          onPress={() => setConfirmando(true)}
          style={({ pressed }) => [
            styles.boton,
            styles.botonEliminar,
            pressed && styles.presionado,
          ]}
        >
          <Text style={styles.textoBotonEliminar}>× Eliminar</Text>
        </Pressable>
      </View>
      {reporte.remoto_id === null && (
        <Pressable
          accessibilityRole="button"
          disabled={publicando}
          onPress={() => onPublicar(reporte)}
          style={({ pressed }) => [
            styles.botonPublicar,
            pressed && styles.presionado,
            publicando && styles.deshabilitado,
          ]}
        >
          <Text style={styles.textoBotonPublicar}>
            {publicando ? "Publicando…" : "☁ Publicar en la comunidad"}
          </Text>
        </Pressable>
      )}
      {reporte.remoto_id !== null && (
        <Text style={styles.publicado}>☁ Publicado en la comunidad</Text>
      )}
      <Link
        asChild
        href={
          `/reporte/${reporte.id}` as Parameters<typeof router.push>[0]
        }
      >
        <Pressable
          accessibilityRole="link"
          style={({ pressed }) => [
            styles.botonDetalle,
            pressed && styles.presionado,
          ]}
        >
          <Text style={styles.textoBotonDetalle}>Ver detalle</Text>
        </Pressable>
      </Link>

      {confirmando && (
        <View style={styles.confirmacion}>
          <Text style={styles.textoConfirmacion}>
            ¿Eliminar este reporte definitivamente?
          </Text>
          <View style={styles.accionesConfirmacion}>
            <Pressable
              accessibilityRole="button"
              onPress={() => setConfirmando(false)}
              style={styles.botonCancelar}
            >
              <Text style={styles.textoCancelar}>Cancelar</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setConfirmando(false);
                onEliminar(reporte);
              }}
              style={styles.botonConfirmar}
            >
              <Text style={styles.textoConfirmar}>Sí, eliminar</Text>
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    backgroundColor: Colores.tarjeta,
    borderColor: Colores.borde,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 12,
    padding: 16,
  },
  cabecera: { flexDirection: "row", gap: 12 },
  icono: { fontSize: 24, paddingTop: 2 },
  contenido: { flex: 1 },
  titulo: { color: Colores.texto, fontSize: 16, fontWeight: "700" },
  resuelto: { color: Colores.textoSuave, textDecorationLine: "line-through" },
  detalle: { color: Colores.textoSuave, fontSize: 13, marginTop: 5 },
  fecha: { color: Colores.textoSuave, fontSize: 12, marginTop: 4 },
  coordenadas: { color: Colores.primario, fontSize: 10, marginTop: 5 },
  miniatura: {
    backgroundColor: Colores.borde,
    borderRadius: 9,
    height: 66,
    width: 76,
  },
  acciones: { flexDirection: "row", gap: 10, marginTop: 14 },
  boton: {
    alignItems: "center",
    borderRadius: 10,
    flex: 1,
    justifyContent: "center",
    minHeight: 40,
    paddingHorizontal: 10,
  },
  botonEstado: { backgroundColor: "#E4FAFC" },
  botonEliminar: { backgroundColor: "#FFF0F0" },
  botonPublicar: {
    alignItems: "center",
    backgroundColor: "#DDF5EE",
    borderRadius: 9,
    justifyContent: "center",
    marginTop: 10,
    minHeight: 38,
  },
  textoBotonPublicar: { color: Colores.primario, fontSize: 13, fontWeight: "700" },
  publicado: {
    color: Colores.exito,
    fontSize: 12,
    fontWeight: "700",
    marginTop: 10,
    textAlign: "center",
  },
  deshabilitado: { opacity: 0.55 },
  textoBotonEstado: { color: Colores.primario, fontSize: 13, fontWeight: "700" },
  textoBotonEliminar: { color: Colores.error, fontSize: 13, fontWeight: "700" },
  botonDetalle: {
    alignItems: "center",
    borderColor: Colores.borde,
    borderRadius: 9,
    borderWidth: 1,
    justifyContent: "center",
    marginTop: 10,
    minHeight: 38,
  },
  textoBotonDetalle: { color: Colores.primario, fontSize: 13, fontWeight: "700" },
  presionado: { opacity: 0.7 },
  confirmacion: {
    borderTopColor: Colores.borde,
    borderTopWidth: 1,
    marginTop: 14,
    paddingTop: 12,
  },
  textoConfirmacion: { color: Colores.texto, fontSize: 14 },
  accionesConfirmacion: { flexDirection: "row", gap: 10, marginTop: 10 },
  botonCancelar: {
    alignItems: "center",
    borderColor: Colores.borde,
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    justifyContent: "center",
    minHeight: 38,
  },
  textoCancelar: { color: Colores.textoSuave, fontWeight: "600" },
  botonConfirmar: {
    alignItems: "center",
    backgroundColor: Colores.error,
    borderRadius: 8,
    flex: 1,
    justifyContent: "center",
    minHeight: 38,
  },
  textoConfirmar: { color: Colores.blanco, fontWeight: "700" },
});
