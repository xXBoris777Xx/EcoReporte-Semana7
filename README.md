# EcoReporte — Semanas 7, 8, 9 y 10

EcoReporte permite registrar incidencias ambientales de una comunidad y
consultarlas desde el mismo teléfono, incluso después de cerrar y volver a
abrir la aplicación. Los reportes y las cuentas se guardan en tablas separadas
de la base local SQLite. La app incluye filtro por categoría, detalle de
reportes, autenticación local con rutas protegidas y evidencia fotográfica con
ubicación y notificaciones locales. Este README reúne la evolución del
proyecto: reportes y persistencia en la **Semana 7**, registro y acceso en la
**Semana 8**, cámara, GPS y notificaciones en la **Semana 9**, y publicación
en la nube con mapa comunitario en la **Semana 10**.

## Ejecutar y comprobar en Expo Go

```bash
npm install
npx expo start
```

Escanea el QR con Expo Go. El teléfono y la computadora deben estar en la misma
red; si no lo están, prueba `npx expo start --tunnel`.

Ruta de comprobación de las tres semanas:

1. **Semana 7:** crea varios reportes, cambia su estado, filtra por categoría,
   abre el detalle y comprueba que siguen después de reiniciar la app.
2. **Semana 8:** registra una cuenta, edita el perfil, cierra sesión y vuelve a
   entrar. Prueba también el correo duplicado y una contraseña incorrecta.
3. **Semana 9:** crea un reporte con foto y GPS, confirma que aparece la
   notificación local y luego elimina el reporte para comprobar la limpieza de
   la foto.
4. Repite el flujo de Semana 9 denegando los permisos: el reporte debe poder
   guardarse sin foto ni ubicación. Las capturas reales de estas pruebas aún
   deben tomarse en el teléfono y agregarse a `docs/evidencias/`.
5. **Semana 10:** configura Supabase, publica un reporte con o sin ubicación y abre
   la pestaña **Mapa**. Desactiva la red y confirma que el reporte sigue en
   SQLite; al volver a conectarte, debe publicarse automáticamente.

## Semana 7: reportes y persistencia local

### Objetivo y reto elegido

El objetivo de esta semana es registrar incidencias ambientales y consultarlas
desde la misma app. El reto principal es el **filtro de reportes por
categoría**; también se implementa el detalle individual. Los reportes se
guardan localmente para que continúen disponibles al cerrar y volver a abrir la
aplicación. Las categorías son Basura, Áreas verdes, Agua y Otro.

### Qué datos se guardan, dónde y por qué

Los reportes guardan un identificador, título, categoría, barrio, estado
(pendiente o resuelto) y fecha de creación. Se almacenan en una base SQLite
llamada `ecoreporte.db`, creada dentro del espacio privado de la aplicación en
el teléfono. SQLite es apropiada para estos registros relacionados porque
permite consultarlos, filtrarlos y modificarlos mediante operaciones SQL. La
base sobrevive al cierre y reapertura de la app; la documentación de Expo
describe SQLite como una base persistente integrada en la aplicación
[1]. El acceso y las operaciones de reportes están separados de las
pantallas en `src/db/`.

El perfil anterior se conserva en `perfiles` para la migración. Las cuentas
nuevas están en `usuarios`; cada reporte se relaciona con su usuario mediante
`usuario_id`. La base local `ecoreporte.db` no envía ni sincroniza datos y no se
consulta desde pgAdmin. La contraseña no se guarda en texto plano: se guarda un
hash con sal aleatoria en `usuarios`. La base SQLite no está cifrada y el
prototipo no debe utilizarse para información sensible ni como servicio de
producción.

### Fragmento de guardado y explicación

Este es el guardado de un reporte en `src/db/reportes.ts`:

```ts
await db.runAsync(
  `INSERT INTO reportes
    (titulo, categoria, barrio, resuelto, creado_en, perfil_id, usuario_id)
   VALUES (?, ?, ?, 0, ?, NULL, ?)`,
  datos.titulo.trim(),
  datos.categoria,
  datos.barrio.trim(),
  new Date().toISOString(),
  usuarioId,
);
```

1. `db.runAsync` ejecuta una operación de escritura en la conexión SQLite que
   comparte la aplicación.
2. La sentencia `INSERT` enumera las columnas y usa `?` como marcadores para
   los valores recibidos; no concatena el texto escrito por la persona en SQL.
3. Los argumentos siguientes se enlazan, en orden, a los marcadores: título sin
   espacios sobrantes, categoría, barrio y fecha/hora actual.
4. `resuelto` comienza en `0` (pendiente), `perfil_id` queda nulo para no
   asociar el reporte al perfil legado y `usuario_id` identifica a su autor.

Usar parámetros evita que el contenido del título se interprete como parte de
la consulta SQL. SQLite permite enlazar valores a los marcadores de parámetros
en sentencias preparadas [2]. La capa de datos también implementa
`SELECT`, `UPDATE` y `DELETE` con parámetros y filtra cada operación por
`usuario_id`. La migración de `src/db/database.ts` conserva reportes y perfiles
previos, crea las tablas de cuentas/sesiones y añade la columna de propietario
sin borrar registros.

### Mapa de cambios de Semana 7

La tabla identifica los módulos base de reportes; esos mismos archivos se
ampliaron en las semanas 8 y 9, no se crearon copias separadas por semana.

| Archivo | Función |
| --- | --- |
| `src/db/database.ts` | Apertura y creación inicial de la base SQLite local. |
| `src/db/reportes.ts` | Operaciones de creación, consulta, actualización y borrado de reportes. |
| `src/app/(tabs)/index.tsx` | Formulario, lista, filtro por categoría y acciones de reportes. |
| `src/components/ReporteItem.tsx` | Presentación de cada reporte y sus acciones en la lista. |
| `src/app/reporte/[id].tsx` | Vista del detalle individual del reporte. |

## Semana 8: registro y acceso

El registro valida nombre de 3 a 80 caracteres, formato de correo, contraseña
de 8 a 72 caracteres con letra y número, y confirmación idéntica. Los correos
se recortan y convierten a minúsculas; el índice único de SQLite impide crear
dos cuentas con el mismo correo incluso si cambia el uso de mayúsculas. El
inicio de sesión muestra un mensaje genérico si el correo o la contraseña no
coinciden y bloquea ese correo durante 30 segundos después de tres errores.

Al autenticar, se genera un token aleatorio. En iOS y Android se guarda en
SecureStore; SQLite conserva solamente el hash del token y su vencimiento a
siete días. Las pantallas de reportes, detalle y perfil están protegidas; las
consultas y modificaciones de reportes requieren el identificador de usuario
actual. En web la sesión vive solo en memoria porque SecureStore no es
compatible allí; al recargar la página se debe iniciar sesión otra vez.

La migración v3 mantiene los datos anteriores. Al crear la primera cuenta, los
reportes heredados que aún no tengan propietario se asignan a ese usuario; las
cuentas siguientes no reciben reportes ajenos. El perfil guardado anteriormente
en AsyncStorage [4] se conserva durante la migración y se propone como dato
inicial del formulario de registro. La navegación de las pantallas protegidas
se implementa con Expo Router [3].

## Semana 9: foto, ubicación y notificación

### Objetivo y funcionamiento

La práctica agrega evidencia visual y ubicación opcionales a cada reporte, y
muestra una notificación local después de guardarlo. La app solicita permisos
cuando la persona pulsa la acción correspondiente; no consulta la cámara, la
galería ni el GPS en segundo plano. Si se rechaza un permiso, el reporte puede
guardarse sin esa evidencia.

- **Foto:** `expo-image-picker` permite tomar una foto o seleccionar una imagen
  de la galería. Al guardar, `expo-file-system` copia el archivo al directorio
  privado persistente `reportes/` dentro del espacio de documentos de la app.
  SQLite conserva la URI local; la lista muestra una miniatura y el detalle la
  foto.
- **Ubicación:** `expo-location` pide permiso de primer plano cuando se pulsa
  **Obtener GPS**, obtiene coordenadas y trata de sugerir un barrio mediante
  geocodificación inversa. La sugerencia es aproximada; si falla, se conservan
  las coordenadas. Se muestran con cinco decimales.
- **Notificación:** `expo-notifications` programa una notificación local al
  completar el guardado. La denegación de este permiso no cancela ni revierte
  el reporte. Las notificaciones remotas no están habilitadas ni forman parte
  de esta práctica [5]–[8].
- **Borrado:** al eliminar un reporte se borra primero su registro SQLite y
  después su archivo de foto. Si no se puede borrar el archivo, la app informa
  que quedó una foto local pendiente de limpieza.

La migración v4 conserva el esquema y los datos de autenticación de la v3 y
añade `foto_uri`, `latitud` y `longitud` como columnas opcionales a `reportes`.
Así, los reportes previos y los nuevos reportes sin foto o GPS siguen siendo
válidos. El formulario permanece en `ListHeaderComponent` de `FlatList`, por lo
que el formulario y la lista comparten el desplazamiento de la pantalla.

### Comparación de alternativas

La selección prioriza compatibilidad con el proyecto Expo SDK 58, funcionamiento
en Expo Go para probar en el teléfono y menor configuración nativa adicional.
La comparación se basa en la documentación consultada el 8 de diciembre de
2026; no significa que las alternativas sean inadecuadas para otros proyectos.

| Función | Seleccionada | Alternativa comparada | Motivo para esta app |
| --- | --- | --- | --- |
| Tomar o elegir foto | `expo-image-picker` [5] | `react-native-image-picker` [9] | Expo documenta su integración con Expo Go y su plugin de permisos. La alternativa ofrece cámara y biblioteca de medios, pero es un módulo nativo de React Native. |
| Guardar la foto localmente | `expo-file-system` [6] | `react-native-fs` [10] | Se usa la API `File`/`Directory` compatible con el SDK del proyecto para copiar y borrar archivos. La alternativa también ofrece acceso nativo al sistema de archivos. |
| Obtener coordenadas GPS | `expo-location` [7] | `react-native-geolocation-service` [11] | Expo cubre permisos y ubicación dentro del entorno ya configurado; la alternativa es específica de React Native y iOS/Android. |
| Convertir coordenadas en una dirección aproximada | `Location.reverseGeocodeAsync` [7] | Google Geocoding API [12] | Se reutiliza el módulo instalado y no se agrega una clave de servicio a la app. Google ofrece geocodificación inversa como servicio web, pero exige configurar credenciales y conectividad. |
| Mostrar notificación local | `expo-notifications` [8] | Notifee [13] | Las notificaciones locales de Expo están disponibles en Expo Go. Notifee es una alternativa de notificaciones locales para React Native que puede convenir en proyectos con configuración nativa propia. |

### Evidencia en el código

El guardado prepara la foto persistente antes de insertar el reporte y guarda
junto a él la URI y las coordenadas. Después de actualizar la lista, se intenta
mostrar la notificación; un fallo de notificación se comunica sin presentar el
guardado como fallido:

```ts
const fotoPermanente = fotoUri
  ? await guardarFotoPermanente(fotoUri)
  : null;

await crearReporte(db, user.id, {
  titulo: tituloGuardado,
  categoria,
  barrio,
  foto_uri: fotoPermanente,
  latitud: ubicacion?.latitud ?? null,
  longitud: ubicacion?.longitud ?? null,
});
```

La operación de persistencia y sus validaciones están en `src/db/reportes.ts`;
la migración está en `src/db/database.ts`; las llamadas a las APIs nativas se
mantienen separadas en `src/native/`; y la interfaz está integrada en
`src/components/FotoYUbicacion.tsx` y `src/app/(tabs)/index.tsx`.

### Conclusión y límites

La app ya puede relacionar un reporte con una foto guardada dentro del teléfono,
coordenadas GPS y una notificación local, sin hacer obligatorias esas funciones.
La migración incremental evita reemplazar las cuentas y sesiones creadas en
Semana 8. La geolocalización depende de que el servicio de ubicación del
dispositivo esté activo; el barrio obtenido por geocodificación es orientativo,
no una dirección validada. Los archivos permanecen en el almacenamiento
privado de la app y no se sincronizan con un servidor. La prueba de permisos,
persistencia, notificación y borrado en un teléfono físico todavía debe
documentarse con capturas reales; no se deben presentar capturas de las
instrucciones como evidencia de ejecución.

### Seguridad y límites

El hash iterado SHA-256 incluido para esta práctica es demostrativo y **no** es
un algoritmo recomendado para producción. La app funciona completamente en el
dispositivo: no verifica que el correo pertenezca a la persona, no envía enlace
de recuperación, no permite cambiar contraseña ni sincroniza entre teléfonos.
Una aplicación real debe autenticar en un backend con TLS, usar un algoritmo
robusto de derivación como Argon2id/scrypt/bcrypt/PBKDF2 con parámetros
adecuados, verificar y recuperar correos, y definir autorización y respaldo de
datos en el servidor.

### Mapa de cambios de Semana 8

| Archivo | Cambio |
| --- | --- |
| `src/app/(auth)/login.tsx`, `registro.tsx` | Formularios de entrada/registro, validaciones visibles y mensajes de error. |
| `src/components/AuthShell.tsx`, `AuthField.tsx` | Diseño aqua/vegetal, campos reutilizables y opción de mostrar contraseña. |
| `src/app/_layout.tsx`, `src/app/(auth)/_layout.tsx`, `src/app/(tabs)/_layout.tsx` | Navegación con rutas protegidas y pestañas. |
| `src/context/SessionContext.tsx` | Estado global de sesión y acciones de cuenta. |
| `src/db/auth.ts`, `src/security/credentials.ts`, `src/security/sessionToken.ts` | Registro, acceso, hash, bloqueo, expiración y almacenamiento seguro de token. |
| `src/db/database.ts` | Migración v3 para usuarios, sesiones, intentos y propietario del reporte. |
| `src/db/reportes.ts`, `src/app/(tabs)/index.tsx`, `src/app/reporte/[id].tsx` | Asociación y filtro de reportes por usuario. |
| `src/app/(tabs)/perfil.tsx` | Perfil de cuenta, edición de nombre/barrio y cierre de sesión. |

### Mapa de cambios de Semana 9

| Archivo | Cambio |
| --- | --- |
| `app.json` | Plugins y mensajes en español para los permisos de cámara, fotos, ubicación y notificaciones locales. |
| `src/db/database.ts` | Migración v4 con foto y coordenadas opcionales; conserva las migraciones anteriores. |
| `src/db/reportes.ts` | Persistencia de URI/coordenadas, validación de rangos GPS y conteo de pendientes. |
| `src/native/camara.ts`, `src/native/ubicacion.ts`, `src/native/notificaciones.ts` | Permisos bajo demanda, copia y limpieza de fotos, GPS/geocodificación y notificación local. |
| `src/components/FotoYUbicacion.tsx` | Controles de cámara, galería, vista previa, ubicación y mensajes de permisos. |
| `src/app/(tabs)/index.tsx`, `src/components/ReporteItem.tsx`, `src/app/reporte/[id].tsx` | Guardado, miniatura, coordenadas, notificación y presentación de foto/datos en detalle. |

## Semana 10: Supabase y mapa comunitario

### Objetivo y funcionamiento

La Semana 10 conserva SQLite como almacenamiento local y agrega Supabase como
servicio remoto de lectura y publicación. La aplicación puede seguir creando,
consultando y eliminando reportes locales sin internet. Solo puede publicarse
un reporte que tenga latitud y longitud; la foto no se envía a Supabase.

- **Base remota:** `supabase/esquema.sql` crea `public.reportes_publicos`, con
  validaciones de título, categoría, barrio y coordenadas.
- **Seguridad:** Row Level Security permite a la clave pública leer e insertar
  reportes, pero no actualizar ni eliminar. La política de inserción exige
  `resuelto = false`.
- **Configuración:** el cliente usa `EXPO_PUBLIC_SUPABASE_URL` y
  `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Son variables públicas y deben
  protegerse mediante RLS; nunca se coloca una clave `service_role` en la app.
- **Publicación:** el botón **Publicar en la comunidad** inserta el reporte con
  o sin coordenadas y guarda el identificador remoto en `reportes.remoto_id`.
- **Modo offline:** si falla la red o Supabase tarda más de ocho segundos, el
  reporte permanece en SQLite y aparece como pendiente de publicación. Cuando
  vuelve la conexión, los pendientes se sincronizan automáticamente.
- **Mapa:** la pestaña **Mapa** combina los reportes locales del usuario con
  los reportes públicos. En navegador se muestra una lista enlazada a
  OpenStreetMap; Android e iOS usan `react-native-maps`.
- **Borrado:** eliminar un reporte publicado elimina su copia local, pero no
  elimina el registro público porque la app no tiene permiso de borrado.

### Configuración de Supabase

1. Crea un proyecto gratuito en Supabase y espera a que termine de iniciarse.
2. Si creaste la tabla con una versión anterior, ejecuta primero
   [`supabase/migracion-sin-gps.sql`](./supabase/migracion-sin-gps.sql).
3. Abre **SQL Editor**, pega el contenido de
   [`supabase/esquema.sql`](./supabase/esquema.sql) y ejecuta `Run`.
4. En **Project Settings -> API Keys**, copia la URL y la clave publicable.
5. Copia [`.env.example`](./.env.example) como `.env` y reemplaza los valores:

```env
EXPO_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxxxxxxxxxxxxxxxxxxxxxxx
```

6. Reinicia Expo después de crear o modificar `.env`.

El archivo `.env` está excluido por Git. Si no existe configuración válida, la
app conserva el funcionamiento local y muestra un aviso para configurar
Supabase.

### Migración local v5

La versión 5 conserva las migraciones 1 a 4 y agrega `remoto_id` a
`reportes`. Esta columna identifica la copia publicada y evita volver a
publicar ese mismo registro. Los reportes anteriores quedan con `remoto_id =
NULL`, así que siguen siendo locales hasta que se publiquen.

### Evidencia en el código

El servicio usa una promesa con límite de tiempo para no bloquear la interfaz:

```ts
const { data, error } = await conLimite(
  obtenerSupabase()
    .from("reportes_publicos")
    .insert(reporte)
    .select("id")
    .single(),
);
```

Si hay error o vence el límite, la aplicación informa el problema y conserva
el reporte local. La lista de reportes públicos se consulta con la clave
publicable y las políticas RLS del servidor.

### Resultados esperados

| Acción | Resultado |
| --- | --- |
| Abrir con reportes de Semana 9 | Permanecen en la lista mediante la migración v5. |
| Publicar con ubicación | Aparece "Publicado en la comunidad" y se guarda `remoto_id`. |
| Publicar sin ubicación | Se publica sin coordenadas; no aparece como pin en el mapa. |
| Tocar **Publicar** sin internet | El reporte sigue local y muestra un aviso. |
| Recuperar internet | Los reportes pendientes se publican automáticamente. |
| Abrir el mapa con internet | Se muestran los pines propios y los públicos. |
| Abrir el mapa sin internet | Se mantienen los pines locales y aparece un aviso. |
| Eliminar un reporte publicado | Se elimina del teléfono, no de la nube. |
| Ejecutar sin `.env` | Se muestra "Falta configurar Supabase"; SQLite continúa funcionando. |

### Limitaciones

Supabase no reemplaza la autenticación local de Semana 8: la tabla pública no
guarda nombre, correo ni cuenta. Cualquier persona con la clave publicable
puede insertar reportes, por lo que el proyecto no debe usarse como sistema
oficial sin autenticación, moderación y políticas más estrictas. La
geolocalización depende del dispositivo y el mapa requiere conexión para cargar
los reportes comunitarios. Los reportes sin GPS siguen visibles en la lista,
pero no tienen pin. Expo Go incluye `react-native-maps`, pero una aplicación
de producción puede necesitar una API key de Google Maps en Android
según el flujo de compilación.

### Mapa de cambios de Semana 10

| Archivo | Cambio |
| --- | --- |
| `.env.example`, `.gitignore` | Variables públicas de ejemplo y exclusión del `.env` real. |
| `supabase/esquema.sql` | Tabla pública, validaciones, permisos y políticas RLS. |
| `src/services/supabase.ts` | Creación segura del cliente con clave publicable. |
| `src/services/reportesNube.ts` | Publicación y consulta con límite de ocho segundos. |
| `src/db/database.ts`, `src/db/reportes.ts` | Migración v5, `remoto_id`, publicación y cola local. |
| `src/components/ReporteItem.tsx`, `src/app/(tabs)/index.tsx` | Botón de publicación y sincronización automática. |
| `src/app/(tabs)/mapa.tsx`, `src/components/MapaReportes*.tsx` | Mapa móvil y vista de enlaces para navegador. |
| `src/app/(tabs)/_layout.tsx` | Nueva pestaña Mapa. |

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
![Captura de referencia de las instrucciones de la práctica](image.png)
Las siguientes capturas deben tomarse de la aplicación real en Expo Go. No se
añaden imágenes simuladas ni capturas de las instrucciones como evidencia.
Guárdalas en `docs/evidencias/` y reemplaza cada estado por la imagen:

| Archivo sugerido | Qué debe mostrar | Estado |
| --- | --- | --- |
| `01-cuenta-creada.png` | Cuenta registrada y pantalla de reportes | Pendiente: tomar en el teléfono |
| `02-reportes-reabiertos.png` | Lista de reportes después de cerrar y volver a abrir la app | Pendiente: tomar en el teléfono |
| `03-filtro-categoria.png` | Lista con una categoría seleccionada y sus resultados | Pendiente: tomar en el teléfono |
| `04-foto-persistente.png` | Reporte con miniatura, y foto visible en el detalle después de reabrir la app | Pendiente: tomar en el teléfono |
| `05-ubicacion-gps.png` | Permiso concedido y coordenadas mostradas con cinco decimales | Pendiente: tomar en el teléfono |
| `06-notificacion-local.png` | Notificación que aparece al guardar un reporte | Pendiente: tomar en el teléfono |
| `07-permiso-denegado.png` | Reporte guardado sin foto o GPS después de denegar el permiso | Pendiente: tomar en el teléfono |
| `08-foto-eliminada.png` | Confirmación del borrado del reporte que tenía una foto adjunta | Pendiente: tomar en el teléfono |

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

| Solicitud | Qué respondió o produjo la IA | Qué se verificó o cambió |
| --- | --- | --- |
| Compartió las instrucciones iniciales y pidió ayuda con la práctica. | Revisó el proyecto y creó la persistencia SQLite, el perfil local, las pestañas de reportes/perfil y el CRUD. | Se ejecutaron TypeScript, lint, Expo Doctor y exportación Android; falta comprobarlo en Expo Go. |
| Preguntó dónde ver los datos y si podía usar pgAdmin. | Aclaró que el perfil y los reportes se ven en sus pestañas y que pgAdmin administra PostgreSQL, no la base SQLite del teléfono. | Se mantuvo SQLite para la persistencia local. |
| Compartió la rúbrica completa y preguntó si el trabajo coincidía. | Comparó el código con las partes A, B y C e identificó que faltaban el informe completo y evidencias reales. | Se amplió este README con explicación, fuentes citadas, declaración de IA y trazabilidad. |
| Pidió “haz todas las partes”. | Se completaron las secciones documentales posibles y se preparó una lista concreta de evidencias. | Las capturas físicas, la demostración en clase y el push dependen del teléfono y del enlace remoto del repositorio. |
| Confirmó que la docente pidió usar SQLite. | Se explicó que reportes ya estaban en SQLite y que el perfil estaba en AsyncStorage. | Se migró el perfil a una tabla SQLite separada y se añadió una migración para conservar los perfiles guardados anteriormente. |
| Compartió las instrucciones de autenticación y pidió un diseño vegetal, además de contemplar errores de correo y contraseña. | Se añadieron registro e inicio de sesión, manejo de correo duplicado, validación y confirmación de contraseña, bloqueo temporal, sesión local y filtros de propiedad para reportes. | Se revisa TypeScript, lint y exportación Android; la prueba final en un teléfono físico queda pendiente. |
| Compartió las instrucciones de Semana 9 y pidió continuar el trabajo en el repositorio de Semana 7. | Se añadieron adjuntos de foto, ubicación GPS, notificación local y la migración incremental v4, además de la comparación de librerías y la documentación técnica. | TypeScript, lint, Expo Doctor y exportación Android pasan; la validación física en Expo Go sigue pendiente. |
| Compartió la guía de Semana 10 y pidió integrar Supabase y mapa comunitario. | Se creó el esquema público con RLS, el cliente con variables públicas, publicación local/remota, cola offline y mapa con reportes propios/comunitarios. | TypeScript y lint pasan; falta crear el proyecto Supabase, ejecutar el SQL y probarlo con datos reales. |

## Estructura principal

- `src/app/(tabs)/index.tsx`: creación, lista y filtro de reportes.
- `src/app/reporte/[id].tsx`: detalle de un reporte.
- `src/app/(tabs)/perfil.tsx`: edición del perfil y cierre de sesión.
- `src/app/(auth)/login.tsx`, `src/app/(auth)/registro.tsx`: autenticación.
- `src/db/database.ts`: creación y migración de SQLite.
- `src/db/reportes.ts`: validaciones y operaciones CRUD limitadas por usuario.
- `src/db/auth.ts`: reglas de registro, sesión y bloqueo temporal.
- `src/components/FotoYUbicacion.tsx`: adjuntar foto y solicitar la ubicación.
- `src/native/`: acceso a cámara/galería, archivos, GPS y notificaciones locales.
- `src/services/`: cliente Supabase y operaciones sobre reportes públicos.
- `src/app/(tabs)/mapa.tsx`: mapa de reportes locales y comunitarios.
- `supabase/esquema.sql`: esquema público y políticas RLS.
- `src/security/`: hash de contraseña, token y almacenamiento seguro.
- `src/storage/perfil.ts`: validación y operaciones del perfil en SQLite.

## Referencias (formato IEEE)

[1] Expo, “SQLite (SDK 58),” *Expo Documentation*. [En línea]. Disponible en:
https://docs.expo.dev/versions/v58.0.0/sdk/sqlite.md. [Consultado: 8-dic-2026].

[2] SQLite, “Binding values to prepared statements.” [En línea]. Disponible en:
https://www.sqlite.org/c3ref/bind_blob.html. [Consultado: 8-dic-2026].

[3] Expo, “Expo Router (SDK 58),” *Expo Documentation*. [En línea]. Disponible
en: https://docs.expo.dev/versions/v58.0.0/sdk/router.md. [Consultado:
8-dic-2026].

[4] React Native Async Storage, “React Native Async Storage,” *GitHub*.
[En línea]. Disponible en:
https://github.com/react-native-async-storage/async-storage. [Consultado:
8-dic-2026].

[5] Expo, “ImagePicker (SDK 58),” *Expo Documentation*. [En línea]. Disponible
en: https://docs.expo.dev/versions/v58.0.0/sdk/imagepicker/. [Consultado:
8-dic-2026].

[6] Expo, “FileSystem (SDK 58),” *Expo Documentation*. [En línea]. Disponible
en: https://docs.expo.dev/versions/v58.0.0/sdk/filesystem/. [Consultado:
8-dic-2026].

[7] Expo, “Location (SDK 58),” *Expo Documentation*. [En línea]. Disponible
en: https://docs.expo.dev/versions/v58.0.0/sdk/location/. [Consultado:
8-dic-2026].

[8] Expo, “Notifications (SDK 58),” *Expo Documentation*. [En línea].
Disponible en:
https://docs.expo.dev/versions/v58.0.0/sdk/notifications/. [Consultado:
8-dic-2026].

[9] React Native Image Picker, “React Native Image Picker,” *GitHub*.
[En línea]. Disponible en:
https://github.com/react-native-image-picker/react-native-image-picker.
[Consultado: 8-dic-2026].

[10] React Native FS, “React Native FS,” *GitHub*. [En línea]. Disponible en:
https://github.com/itinance/react-native-fs. [Consultado: 8-dic-2026].

[11] A. Gontuk, “React Native Geolocation Service,” *GitHub*. [En línea].
Disponible en: https://github.com/Agontuk/react-native-geolocation-service.
[Consultado: 8-dic-2026].

[12] Google, “Geocoding API overview,” *Google Maps Platform Documentation*.
[En línea]. Disponible en:
https://developers.google.com/maps/documentation/geocoding/overview.
[Consultado: 8-dic-2026].

[13] Invertase, “Notifee: React Native Notifications,” *Notifee Documentation*.
[En línea]. Disponible en:
https://notifee.app/react-native/docs/overview. [Consultado: 8-dic-2026].

[14] Supabase, “JavaScript: Installing,” *Supabase Documentation*. [En línea].
Disponible en: https://supabase.com/docs/reference/javascript/installing.
[Consultado: 15-dic-2026].

[15] Supabase, “Build an Expo user management app,” *Supabase Documentation*.
[En línea]. Disponible en:
https://supabase.com/docs/guides/getting-started/tutorials/with-expo-react-native.
[Consultado: 15-dic-2026].

[16] React Native Maps, “react-native-maps,” *GitHub*. [En línea]. Disponible
en: https://github.com/react-native-maps/react-native-maps. [Consultado:
15-dic-2026].

[17] React Native Community, “NetInfo,” *GitHub*. [En línea]. Disponible en:
https://github.com/react-native-netinfo/react-native-netinfo. [Consultado:
15-dic-2026].

## Verificación técnica

```bash
npx expo lint
npx tsc --noEmit
npx expo-doctor
npx expo export --platform android
```
