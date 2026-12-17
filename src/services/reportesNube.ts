import type { Categoria } from "@/db/reportes";
import { obtenerSupabase } from "@/services/supabase";

const TABLA = "reportes_publicos";
const TIEMPO_LIMITE_MS = 8_000;

export type ReportePublico = {
  id: number;
  titulo: string;
  categoria: Categoria;
  barrio: string;
  latitud: number | null;
  longitud: number | null;
  resuelto: boolean;
  creado_en: string;
};

export type NuevoReportePublico = Pick<
  ReportePublico,
  "titulo" | "categoria" | "barrio" | "latitud" | "longitud"
>;

function conLimite<T>(promesa: PromiseLike<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const temporizador = setTimeout(() => {
      reject(new Error("Supabase tardó demasiado en responder."));
    }, TIEMPO_LIMITE_MS);

    Promise.resolve(promesa).then(
      (resultado) => {
        clearTimeout(temporizador);
        resolve(resultado);
      },
      (causa) => {
        clearTimeout(temporizador);
        reject(causa);
      },
    );
  });
}

export async function publicarReporte(
  reporte: NuevoReportePublico,
): Promise<number> {
  const titulo = reporte.titulo.trim().slice(0, 80);
  const barrio = reporte.barrio.trim().slice(0, 60) || "Sin barrio";
  const coordenadas =
    reporte.latitud !== null && reporte.longitud !== null
      ? {
          latitud: reporte.latitud,
          longitud: reporte.longitud,
        }
      : {};

  const { data, error } = await conLimite(
    obtenerSupabase()
      .from(TABLA)
      .insert({
        titulo,
        categoria: reporte.categoria,
        barrio,
        ...coordenadas,
        resuelto: false,
      })
      .select("id")
      .single(),
  );

  if (error) {
    if (error.code === "23502" && error.message.includes("latitud")) {
      throw new Error(
        "Supabase todavía exige GPS. Ejecuta supabase/migracion-sin-gps.sql en SQL Editor y vuelve a intentar.",
      );
    }
    if (error.code === "42501") {
      throw new Error(
        "Supabase rechazó la publicación por RLS. Ejecuta supabase/esquema.sql y verifica las políticas.",
      );
    }
    throw new Error(`No se pudo publicar el reporte: ${error.message}`);
  }
  if (!data || !Number.isSafeInteger(data.id)) {
    throw new Error("Supabase no devolvió el identificador del reporte.");
  }

  return data.id;
}

export async function listarReportesPublicos(): Promise<ReportePublico[]> {
  const { data, error } = await conLimite(
    obtenerSupabase()
      .from(TABLA)
      .select("id, titulo, categoria, barrio, latitud, longitud, resuelto, creado_en")
      .order("creado_en", { ascending: false }),
  );

  if (error) {
    throw new Error(`No se pudieron cargar los reportes públicos: ${error.message}`);
  }

  return data ?? [];
}
