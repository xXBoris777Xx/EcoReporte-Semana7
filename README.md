# EcoReporte — Semana 7: persistencia local

EcoReporte permite registrar incidencias ambientales de una comunidad y
consultarlas desde el mismo teléfono, incluso después de cerrar y volver a
abrir la aplicación. Los reportes y el perfil se guardan en tablas separadas de
la base local SQLite. Esta entrega implementa el filtro por categoría como reto
principal; también incluye una pantalla de detalle como funcionalidad adicional.

## Ejecutar y comprobar en Expo Go

```bash
npm install
npx expo start
```

Escanea el QR con Expo Go. El teléfono y la computadora deben estar en la misma
red; si no lo están, prueba `npx expo start --tunnel`.

Para comprobar la persistencia:

1. Abre la pestaña **Perfil**, ingresa un nombre y un barrio y guarda.
2. En **Reportes**, crea al menos tres reportes de distintas categorías.
3. Selecciona una categoría para comprobar el filtro.
4. Cierra completamente EcoReporte en el teléfono y vuelve a abrirlo desde Expo
   Go. Confirma que el perfil y la lista sigan guardados.

## Informe breve

### Objetivo y reto elegido

El objetivo de esta práctica es incorporar persistencia local a EcoReporte para
que el perfil de la persona y los reportes comunitarios no desaparezcan al
cerrar la aplicación. Para la Parte A elijo como reto principal el **filtro de
reportes por categoría**. La aplicación también incluye el reto de detalle
individual, pero lo considero una ampliación. Las categorías disponibles son
Basura, Áreas verdes, Agua y Otro.

### Qué datos se guardan, dónde y por qué

Los reportes guardan un identificador, título, categoría, barrio, estado
(pendiente o resuelto) y fecha de creación. Se almacenan en una base SQLite
llamada `ecoreporte.db`, creada dentro del espacio privado de la aplicación en
el teléfono. SQLite es apropiada para estos registros relacionados porque
permite consultarlos, filtrarlos y modificarlos mediante operaciones SQL. La
base sobrevive al cierre y reapertura de la app; la documentación de Expo
describe SQLite como una base persistente integrada en la aplicación (Expo,
s. f.-b). El acceso y las operaciones de reportes están separados de las
pantallas en `src/db/`.

El perfil guarda nombre, barrio y correo opcional en una tabla `perfiles`, con
un registro local. Los reportes están en una tabla `reportes` separada. Ambas
tablas viven en el archivo SQLite local `ecoreporte.db`: no envían los datos a un
servidor, no sincronizan entre teléfonos y no se consultan desde pgAdmin. La
base no está cifrada; por eso la app no debe guardar contraseñas ni información
sensible allí. La migración de esquema importa el perfil que versiones
anteriores guardaban en AsyncStorage y lo traslada a SQLite una sola vez.

### Fragmento de guardado y explicación

Este es el guardado de un reporte en `src/db/reportes.ts`:

```ts
await db.runAsync(
  `INSERT INTO reportes
    (titulo, categoria, barrio, resuelto, creado_en, perfil_id)
   VALUES (?, ?, ?, 0, ?, (SELECT id FROM perfiles WHERE id = 1))`,
  datos.titulo.trim(),
  datos.categoria,
  datos.barrio.trim(),
  new Date().toISOString(),
);
```

1. `db.runAsync` ejecuta una operación de escritura en la conexión SQLite que
   comparte la aplicación.
2. La sentencia `INSERT` enumera las columnas y usa `?` como marcadores para
   los valores recibidos; no concatena el texto escrito por la persona en SQL.
3. Los argumentos siguientes se enlazan, en orden, a los marcadores: título sin
   espacios sobrantes, categoría, barrio y fecha/hora actual.
4. `resuelto` comienza en `0` (pendiente). `perfil_id` se obtiene de la fila
   local de la tabla `perfiles`, relacionando el reporte con el perfil guardado.

Usar parámetros evita que el contenido del título se interprete como parte de
la consulta SQL. SQLite permite enlazar valores a los marcadores de parámetros
en sentencias preparadas (SQLite, s. f.). La capa de datos también implementa
`SELECT`, `UPDATE` y `DELETE` con parámetros. La migración de
`src/db/database.ts` crea ambas tablas, registra la versión del esquema e
importa el perfil heredado de AsyncStorage si existía.

### Utilidad para una aplicación real en Cuenca

En una aplicación comunitaria de Cuenca, la persistencia local puede ser útil
para anotar problemas de basura, áreas verdes o agua durante recorridos por
barrios, aun cuando la conexión a internet sea inestable. Mantener el barrio,
la categoría, la fecha y el estado permite revisar luego qué reportes siguen
pendientes y organizar conversaciones o jornadas comunitarias con información
más concreta. En esta versión los datos solo permanecen en el teléfono: no se
envían al Municipio ni constituyen reportes oficiales. Para compartirlos entre
vecinos o con una institución se necesitaría posteriormente un backend con
autenticación, sincronización y reglas de privacidad.

### Evidencias solicitadas

Las siguientes capturas deben tomarse de la aplicación real en Expo Go. No se
añaden imágenes simuladas ni capturas de las instrucciones como evidencia.
Guárdalas en `docs/evidencias/` y reemplaza cada estado por la imagen:

| Archivo sugerido | Qué debe mostrar | Estado |
| --- | --- | --- |
| `01-perfil-guardado.png` | Perfil guardado con nombre y barrio de prueba | Pendiente: tomar en el teléfono |
| `02-reportes-reabiertos.png` | Lista de reportes después de cerrar y volver a abrir la app | Pendiente: tomar en el teléfono |
| `03-filtro-categoria.png` | Lista con una categoría seleccionada y sus resultados | Pendiente: tomar en el teléfono |

### Declaración de uso de IA

Para esta entrega se utilizó GitHub Copilot en VS Code como asistente de IA
para proponer y elaborar partes de la capa SQLite, el almacenamiento del perfil,
las pantallas de reportes y el borrador de este informe. También se utilizó
para revisar errores de TypeScript y lint. La IA produjo propuestas de código y
texto; la persona estudiante debe comprobar su funcionamiento en su teléfono,
comprender los cambios y corregir este texto si no representa fielmente su
participación antes de entregar. La implementación no debe presentarse como
trabajo exclusivamente propio sin declarar este apoyo.

### Trazabilidad de consultas

| Prompt del usuario | Qué respondió o produjo la IA | Qué se verificó o cambió |
| --- | --- | --- |
| Compartió las instrucciones iniciales y pidió ayuda con la práctica. | Revisó el proyecto y creó la persistencia SQLite, el perfil local, las pestañas de reportes/perfil y el CRUD. | Se ejecutaron TypeScript, lint, Expo Doctor y exportación Android; falta comprobarlo en Expo Go. |
| Preguntó dónde ver los datos y si podía usar pgAdmin. | Aclaró que el perfil y los reportes se ven en sus pestañas y que pgAdmin administra PostgreSQL, no la base SQLite del teléfono. | Se mantuvo SQLite para la persistencia local. |
| Compartió la rúbrica completa y preguntó si el trabajo coincidía. | Comparó el código con las partes A, B y C e identificó que faltaban el informe completo y evidencias reales. | Se amplió este README con explicación, fuentes citadas, declaración de IA y trazabilidad. |
| Pidió “haz todas las partes”. | Se completaron las secciones documentales posibles y se preparó una lista concreta de evidencias. | Las capturas físicas, la demostración en clase y el push dependen del teléfono y del enlace remoto del repositorio. |
| Confirmó que la docente pidió usar SQLite. | Se explicó que reportes ya estaban en SQLite y que el perfil estaba en AsyncStorage. | Se migró el perfil a una tabla SQLite separada y se añadió una migración para conservar los perfiles guardados anteriormente. |

## Estructura principal

- `src/app/index.tsx`: creación, lista y filtro de reportes.
- `src/app/reporte/[id].tsx`: detalle de un reporte.
- `src/app/perfil.tsx`: edición y borrado del perfil.
- `src/db/database.ts`: creación y migración de SQLite.
- `src/db/reportes.ts`: validaciones y operaciones CRUD parametrizadas.
- `src/storage/perfil.ts`: validación y operaciones del perfil en SQLite.

## Referencias (APA 7.ª edición)

Expo. (s. f.-a). *Expo Router (SDK 58)*. Expo Documentation.
https://docs.expo.dev/versions/v58.0.0/sdk/router.md

Expo. (s. f.-b). *SQLite (SDK 58)*. Expo Documentation.
https://docs.expo.dev/versions/v58.0.0/sdk/sqlite.md

React Native Async Storage. (s. f.). *React Native Async Storage* [Repositorio
de código]. GitHub.
https://github.com/react-native-async-storage/async-storage

SQLite. (s. f.). *Binding values to prepared statements*. SQLite.
https://www.sqlite.org/c3ref/bind_blob.html

## Verificación técnica

```bash
npx expo lint
npx tsc --noEmit
npx expo-doctor
npx expo export --platform android
```
