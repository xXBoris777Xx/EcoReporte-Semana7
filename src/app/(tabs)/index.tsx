import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import NetInfo from "@react-native-community/netinfo";
import { ReporteItem } from "@/components/ReporteItem";
import { FotoYUbicacion } from "@/components/FotoYUbicacion";
import { Colores } from "@/constants/colores";
import { useSession } from "@/context/SessionContext";
import {
  borrarReporte,
  cambiarEstadoReporte,
  contarReportesPendientes,
  CATEGORIAS,
  crearReporte,
  listarReportes,
  listarReportesPendientesPublicacion,
  marcarReportePublicado,
  type Categoria,
  type Reporte,
  validarReporte,
} from "@/db/reportes";
import { publicarReporte } from "@/services/reportesNube";
import { supabaseConfigurado } from "@/services/supabase";
import { borrarFotoPermanente, guardarFotoPermanente } from "@/native/camara";
import { notificarReporteGuardado } from "@/native/notificaciones";
import type { UbicacionReporte } from "@/native/ubicacion";

type FiltroCategoria = Categoria | "todas";

export default function ReportesScreen() {
  const db = useSQLiteContext();
  const { user } = useSession();
  const [reportes, setReportes] = useState<Reporte[]>([]);
  const [titulo, setTitulo] = useState("");
  const [categoria, setCategoria] = useState<Categoria | null>(null);
  const [filtro, setFiltro] = useState<FiltroCategoria>("todas");
  const [barrio, setBarrio] = useState("");
  const [fotoUri, setFotoUri] = useState<string | null>(null);
  const [ubicacion, setUbicacion] = useState<UbicacionReporte | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const [conectado, setConectado] = useState<boolean | null>(null);
  const [publicandoId, setPublicandoId] = useState<number | null>(null);

  useFocusEffect(
    useCallback(() => {
      let activa = true;

      const cargar = async () => {
        try {
          if (!user) {
            setError("Debes iniciar sesión para ver tus reportes.");
            setCargando(false);
            return;
          }
          const lista = await listarReportes(db, user.id);
          if (activa) {
            setReportes(lista);
            setBarrio(user.barrio);
            setError(null);
          }
        } catch (causa) {
          if (activa) {
            setError(
              causa instanceof Error
                ? causa.message
                : "No se pudieron cargar los reportes.",
            );
          }
        } finally {
          if (activa) {
            setCargando(false);
          }
        }
      };

      void cargar();
      return () => {
        activa = false;
      };
    }, [db, user]),
  );

  const reportesVisibles = useMemo(
    () =>
      filtro === "todas"
        ? reportes
        : reportes.filter((reporte) => reporte.categoria === filtro),
    [filtro, reportes],
  );
  const pendientes = reportes.filter((reporte) => reporte.resuelto === 0).length;

  const actualizarLista = useCallback(async () => {
    if (!user) {
      throw new Error("Debes iniciar sesión para ver tus reportes.");
    }
    setReportes(await listarReportes(db, user.id));
  }, [db, user]);

  const publicarReporteLocal = useCallback(
    async (reporte: Reporte) => {
      if (!user) {
        throw new Error("Debes iniciar sesión para publicar un reporte.");
      }
      if (!supabaseConfigurado()) {
        throw new Error(
          "Falta configurar Supabase. Revisa el archivo .env y reinicia Expo.",
        );
      }
      if (reporte.remoto_id !== null) {
        throw new Error(
          "Este reporte ya está publicado en la comunidad.",
        );
      }

      const remotoId = await publicarReporte({
        titulo: reporte.titulo,
        categoria: reporte.categoria,
        barrio: reporte.barrio,
        latitud: reporte.latitud,
        longitud: reporte.longitud,
      });
      await marcarReportePublicado(db, user.id, reporte.id, remotoId);
      await actualizarLista();
    },
    [actualizarLista, db, user],
  );

  const sincronizarPendientes = useCallback(async () => {
    if (!user || !supabaseConfigurado()) {
      return;
    }

    const pendientes = await listarReportesPendientesPublicacion(db, user.id);
    if (pendientes.length === 0) {
      return;
    }

    let publicados = 0;
    for (const reporte of pendientes) {
      try {
        await publicarReporteLocal(reporte);
        publicados += 1;
      } catch {
        break;
      }
    }

    if (publicados > 0) {
      setMensaje(
        `${publicados} ${publicados === 1 ? "reporte se publicó" : "reportes se publicaron"} al recuperar la conexión.`,
      );
    }
  }, [db, publicarReporteLocal, user]);

  useEffect(() => {
    return NetInfo.addEventListener((estado) => {
      const hayConexion = estado.isConnected === true;
      setConectado(hayConexion);
      if (hayConexion) {
        void sincronizarPendientes();
      }
    });
  }, [sincronizarPendientes]);

  const publicar = async (reporte: Reporte) => {
    setError(null);
    setMensaje(null);
    setPublicandoId(reporte.id);
    try {
      await publicarReporteLocal(reporte);
      setMensaje("Reporte publicado en la comunidad.");
    } catch (causa) {
      setMensaje(
        causa instanceof Error
          ? `El reporte sigue en tu celular: ${causa.message}`
          : "El reporte sigue en tu celular; no se pudo publicar.",
      );
    } finally {
      setPublicandoId(null);
    }
  };

  const guardarReporte = async () => {
    const problema = validarReporte(titulo, categoria);
    if (problema) {
      setError(problema);
      return;
    }
    if (!user || !categoria) {
      setError("Inicia sesión y elige una categoría para continuar.");
      return;
    }

    setError(null);
    setMensaje(null);
    let fotoPermanente: string | null = null;
    let reporteCreadoId: number | null = null;
    const tituloGuardado = titulo.trim();
    try {
      if (fotoUri) {
        fotoPermanente = await guardarFotoPermanente(fotoUri);
      }
      reporteCreadoId = await crearReporte(
        db,
        user.id,
        {
          titulo: tituloGuardado,
          categoria,
          barrio,
          foto_uri: fotoPermanente,
          latitud: ubicacion?.latitud ?? null,
          longitud: ubicacion?.longitud ?? null,
        },
      );
    } catch (causa) {
      let mensajeError =
        causa instanceof Error ? causa.message : "No se pudo guardar el reporte.";
      if (fotoPermanente) {
        try {
          await borrarFotoPermanente(fotoPermanente);
        } catch (errorLimpieza) {
          const detalle =
            errorLimpieza instanceof Error
              ? errorLimpieza.message
              : "No se pudo quitar el archivo local.";
          mensajeError = `${mensajeError} ${detalle}`;
        }
      }
      setError(mensajeError);
      return;
    }

    setTitulo("");
    setCategoria(null);
    setFotoUri(null);
    setUbicacion(null);
    setBarrio(user.barrio);

    try {
      await actualizarLista();
    } catch (causa) {
      setError(
        causa instanceof Error
          ? `El reporte se guardó, pero no se pudo actualizar la lista: ${causa.message}`
          : "El reporte se guardó, pero no se pudo actualizar la lista.",
      );
    }

    try {
      const pendientesActuales = await contarReportesPendientes(db, user.id);
      const resultadoNotificacion = await notificarReporteGuardado(
        tituloGuardado,
        pendientesActuales,
      );
      setMensaje(
        resultadoNotificacion.enviada
          ? "Reporte guardado y notificación mostrada."
          : resultadoNotificacion.mensaje ??
              "Reporte guardado; no se pudo mostrar la notificación.",
      );
    } catch (causa) {
      setMensaje(
        causa instanceof Error
          ? `Reporte guardado, pero no se pudo preparar la notificación: ${causa.message}`
          : "Reporte guardado, pero no se pudo preparar la notificación.",
      );
    }

    if (
      conectado &&
      reporteCreadoId !== null &&
      supabaseConfigurado()
    ) {
      const reporteGuardado = await listarReportes(db, user.id).then((lista) =>
        lista.find((reporte) => reporte.id === reporteCreadoId),
      );
      if (reporteGuardado) {
        try {
          await publicarReporteLocal(reporteGuardado);
          setMensaje("Reporte guardado y publicado en la comunidad.");
        } catch (causa) {
          setMensaje(
            causa instanceof Error
              ? `Reporte guardado en tu celular: ${causa.message}`
              : "Reporte guardado en tu celular; no se pudo publicar.",
          );
        }
      }
    }
  };

  const alternarEstado = async (reporte: Reporte) => {
    setError(null);
    try {
      if (!user) {
        throw new Error("Debes iniciar sesión para actualizar este reporte.");
      }
      await cambiarEstadoReporte(
        db,
        user.id,
        reporte.id,
        reporte.resuelto !== 1,
      );
      await actualizarLista();
    } catch (causa) {
      setError(
        causa instanceof Error
          ? causa.message
          : "No se pudo actualizar el reporte.",
      );
    }
  };

  const eliminar = async (reporte: Reporte) => {
    setError(null);
    try {
      if (!user) {
        throw new Error("Debes iniciar sesión para eliminar este reporte.");
      }
      const fotoEliminada = await borrarReporte(db, user.id, reporte.id);
      try {
        await actualizarLista();
      } catch (causa) {
        setError(
          causa instanceof Error
            ? `El reporte se eliminó, pero no se pudo actualizar la lista: ${causa.message}`
            : "El reporte se eliminó, pero no se pudo actualizar la lista.",
        );
      }
      if (fotoEliminada) {
        try {
          await borrarFotoPermanente(fotoEliminada);
        } catch (causa) {
          setMensaje(
            causa instanceof Error
              ? `El reporte se eliminó, pero no se pudo borrar su foto: ${causa.message}`
              : "El reporte se eliminó, pero no se pudo borrar su foto local.",
          );
        }
      }
    } catch (causa) {
      setError(
        causa instanceof Error
          ? causa.message
          : "No se pudo eliminar el reporte.",
      );
    }
  };

  const encabezado = (
    <View>
      <Text style={styles.tituloPantalla}>Tus reportes ambientales</Text>
      <Text style={styles.subtitulo}>
        Ayuda a mantener tu comunidad limpia y saludable.
      </Text>

      <View style={styles.resumen}>
        <Text style={styles.resumenTexto}>
          {reportes.length} {reportes.length === 1 ? "reporte" : "reportes"}
        </Text>
        <Text style={styles.resumenPendientes}>
          {pendientes} {pendientes === 1 ? "pendiente" : "pendientes"}
        </Text>
      </View>

      <View style={styles.formulario}>
        <Text style={styles.tituloSeccion}>Crear un reporte</Text>
        <TextInput
          accessibilityLabel="Título del reporte"
          onChangeText={setTitulo}
          placeholder="Ej. Basura acumulada en el parque"
          placeholderTextColor={Colores.textoSuave}
          style={styles.input}
          value={titulo}
          maxLength={80}
          returnKeyType="done"
        />
        <Text style={styles.etiqueta}>Categoría</Text>
        <View style={styles.chips}>
          {CATEGORIAS.map((opcion) => {
            const seleccionada = categoria === opcion.valor;
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: seleccionada }}
                key={opcion.valor}
                onPress={() => setCategoria(opcion.valor)}
                style={[
                  styles.chip,
                  seleccionada && styles.chipSeleccionado,
                ]}
              >
                <Text
                  style={[
                    styles.textoChip,
                    seleccionada && styles.textoChipSeleccionado,
                  ]}
                >
                  {opcion.icono} {opcion.etiqueta}
                </Text>
              </Pressable>
            );
          })}
        </View>
        {barrio ? (
          <Text style={styles.textoBarrio}>Se guardará para el barrio: {barrio}</Text>
        ) : (
          <Text style={styles.textoBarrio}>
            Guarda tu barrio en la pestaña Perfil para agregarlo automáticamente.
          </Text>
        )}
        <FotoYUbicacion
          fotoUri={fotoUri}
          ubicacion={ubicacion}
          onFotoChange={setFotoUri}
          onUbicacionChange={(nuevaUbicacion) => {
            setUbicacion(nuevaUbicacion);
            if (nuevaUbicacion?.barrio) {
              setBarrio(nuevaUbicacion.barrio);
            } else if (!nuevaUbicacion) {
              setBarrio(user?.barrio ?? "");
            }
          }}
        />
        <Pressable
          accessibilityRole="button"
          onPress={() => void guardarReporte()}
          style={({ pressed }) => [
            styles.botonCrear,
            pressed && styles.presionado,
          ]}
        >
          <Text style={styles.textoBotonCrear}>Guardar reporte</Text>
        </Pressable>
      </View>

      <Text style={styles.tituloLista}>Reportes recientes</Text>
      <View style={styles.filtros}>
        <FiltroChip
          etiqueta="Todos"
          seleccionado={filtro === "todas"}
          onPress={() => setFiltro("todas")}
        />
        {CATEGORIAS.map((opcion) => (
          <FiltroChip
            etiqueta={opcion.etiqueta}
            key={opcion.valor}
            seleccionado={filtro === opcion.valor}
            onPress={() => setFiltro(opcion.valor)}
          />
        ))}
      </View>
      {error && (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      )}
      {mensaje && <Text style={styles.mensaje}>{mensaje}</Text>}
    </View>
  );

  return (
    <SafeAreaView edges={["top", "left", "right"]} style={styles.safeArea}>
      {cargando ? (
        <View style={styles.cargando}>
          <ActivityIndicator color={Colores.primario} size="large" />
          <Text style={styles.textoCargando}>Cargando reportes…</Text>
        </View>
      ) : (
        <FlatList
          contentContainerStyle={styles.lista}
          data={reportesVisibles}
          keyExtractor={(reporte) => String(reporte.id)}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            <Text style={styles.vacio}>
              {reportes.length === 0
                ? "Todavía no hay reportes. ¡Crea el primero!"
                : "No hay reportes en esta categoría."}
            </Text>
          }
          ListHeaderComponent={encabezado}
          renderItem={({ item }) => (
            <ReporteItem
              onCambiarEstado={alternarEstado}
              onEliminar={eliminar}
              onPublicar={(reporte) => void publicar(reporte)}
              publicando={publicandoId === item.id}
              reporte={item}
            />
          )}
        />
      )}
    </SafeAreaView>
  );
}

function FiltroChip({
  etiqueta,
  seleccionado,
  onPress,
}: {
  etiqueta: string;
  seleccionado: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: seleccionado }}
      onPress={onPress}
      style={[styles.filtro, seleccionado && styles.filtroSeleccionado]}
    >
      <Text
        style={[
          styles.textoFiltro,
          seleccionado && styles.textoFiltroSeleccionado,
        ]}
      >
        {etiqueta}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: Colores.fondo, flex: 1 },
  lista: { padding: 18, paddingBottom: 30 },
  tituloPantalla: { color: Colores.primario, fontSize: 26, fontWeight: "800" },
  subtitulo: { color: Colores.textoSuave, fontSize: 14, marginTop: 5 },
  resumen: {
    alignItems: "center",
    backgroundColor: "#E8F9FB",
    borderRadius: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 18,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  resumenTexto: { color: Colores.primario, fontWeight: "700" },
  resumenPendientes: { color: Colores.textoSuave, fontSize: 13 },
  formulario: {
    backgroundColor: Colores.tarjeta,
    borderColor: Colores.borde,
    borderRadius: 16,
    borderWidth: 1,
    marginTop: 18,
    padding: 16,
  },
  tituloSeccion: { color: Colores.texto, fontSize: 18, fontWeight: "700" },
  input: {
    backgroundColor: Colores.fondo,
    borderColor: Colores.borde,
    borderRadius: 10,
    borderWidth: 1,
    color: Colores.texto,
    fontSize: 15,
    marginTop: 14,
    minHeight: 48,
    paddingHorizontal: 12,
  },
  etiqueta: { color: Colores.texto, fontSize: 14, fontWeight: "600", marginTop: 14 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 9 },
  chip: {
    backgroundColor: Colores.fondo,
    borderColor: Colores.borde,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  chipSeleccionado: { backgroundColor: Colores.primario, borderColor: Colores.primario },
  textoChip: { color: Colores.texto, fontSize: 13 },
  textoChipSeleccionado: { color: Colores.blanco, fontWeight: "700" },
  textoBarrio: { color: Colores.textoSuave, fontSize: 12, marginTop: 12 },
  botonCrear: {
    alignItems: "center",
    backgroundColor: Colores.acento,
    borderRadius: 10,
    justifyContent: "center",
    marginTop: 14,
    minHeight: 48,
  },
  textoBotonCrear: { color: Colores.primario, fontSize: 15, fontWeight: "800" },
  presionado: { opacity: 0.75 },
  tituloLista: {
    color: Colores.primario,
    fontSize: 20,
    fontWeight: "800",
    marginBottom: 12,
    marginTop: 24,
  },
  filtros: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 },
  filtro: {
    backgroundColor: Colores.tarjeta,
    borderColor: Colores.borde,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  filtroSeleccionado: { backgroundColor: "#E8F9FB", borderColor: Colores.acento },
  textoFiltro: { color: Colores.textoSuave, fontSize: 12, fontWeight: "600" },
  textoFiltroSeleccionado: { color: Colores.primario },
  error: {
    backgroundColor: "#FDECEC",
    borderRadius: 9,
    color: Colores.error,
    fontSize: 14,
    marginBottom: 12,
    padding: 12,
  },
  mensaje: {
    backgroundColor: "#E5F6EC",
    borderRadius: 9,
    color: Colores.exito,
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 12,
    padding: 12,
  },
  vacio: {
    color: Colores.textoSuave,
    paddingHorizontal: 8,
    paddingVertical: 22,
    textAlign: "center",
  },
  cargando: { alignItems: "center", flex: 1, justifyContent: "center" },
  textoCargando: { color: Colores.textoSuave, marginTop: 12 },
});
