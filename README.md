# EcoReporte — Persistencia local y autenticación

EcoReporte permite registrar incidencias ambientales de una comunidad y
consultarlas desde el mismo teléfono, incluso después de cerrar y volver a
abrir la aplicación. Los reportes y las cuentas se guardan en tablas separadas
de la base local SQLite. La app incluye filtro por categoría, detalle de
reportes y autenticación local con rutas protegidas.

## Ejecutar y comprobar en Expo Go

```bash
npm install
npx expo start
```

Escanea el QR con Expo Go. El teléfono y la computadora deben estar en la misma
red; si no lo están, prueba `npx expo start --tunnel`.

Para comprobar la persistencia:

1. Crea una cuenta desde **Registro** o entra desde **Iniciar sesión**.
2. En **Perfil**, completa o edita tu nombre y barrio y guarda los cambios.
3. En **Reportes**, crea varios reportes de distintas categorías y prueba el
   filtro y la pantalla de detalle.
4. Cierra la app y vuelve a abrirla. En Android/iOS la sesión se restaura hasta
   siete días; también puedes cerrar sesión y volver a entrar manualmente.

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
en sentencias preparadas (SQLite, s. f.). La capa de datos también implementa
`SELECT`, `UPDATE` y `DELETE` con parámetros y filtra cada operación por
`usuario_id`. La migración de `src/db/database.ts` conserva reportes y perfiles
previos, crea las tablas de cuentas/sesiones y añade la columna de propietario
sin borrar registros.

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
cuentas siguientes no reciben reportes ajenos. El perfil previo se propone como
datos iniciales del formulario de registro.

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
| `01-cuenta-creada.png` | Cuenta registrada y pantalla de reportes | Pendiente: tomar en el teléfono |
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

| Solicitud | Qué respondió o produjo la IA | Qué se verificó o cambió |
| --- | --- | --- |
| Compartió las instrucciones iniciales y pidió ayuda con la práctica. | Revisó el proyecto y creó la persistencia SQLite, el perfil local, las pestañas de reportes/perfil y el CRUD. | Se ejecutaron TypeScript, lint, Expo Doctor y exportación Android; falta comprobarlo en Expo Go. |
| Preguntó dónde ver los datos y si podía usar pgAdmin. | Aclaró que el perfil y los reportes se ven en sus pestañas y que pgAdmin administra PostgreSQL, no la base SQLite del teléfono. | Se mantuvo SQLite para la persistencia local. |
| Compartió la rúbrica completa y preguntó si el trabajo coincidía. | Comparó el código con las partes A, B y C e identificó que faltaban el informe completo y evidencias reales. | Se amplió este README con explicación, fuentes citadas, declaración de IA y trazabilidad. |
| Pidió “haz todas las partes”. | Se completaron las secciones documentales posibles y se preparó una lista concreta de evidencias. | Las capturas físicas, la demostración en clase y el push dependen del teléfono y del enlace remoto del repositorio. |
| Confirmó que la docente pidió usar SQLite. | Se explicó que reportes ya estaban en SQLite y que el perfil estaba en AsyncStorage. | Se migró el perfil a una tabla SQLite separada y se añadió una migración para conservar los perfiles guardados anteriormente. |
| Compartió las instrucciones de autenticación y pidió un diseño vegetal, además de contemplar errores de correo y contraseña. | Se añadieron registro e inicio de sesión, manejo de correo duplicado, validación y confirmación de contraseña, bloqueo temporal, sesión local y filtros de propiedad para reportes. | Se revisa TypeScript, lint y exportación Android; la prueba final en un teléfono físico queda pendiente. |

## Estructura principal

- `src/app/(tabs)/index.tsx`: creación, lista y filtro de reportes.
- `src/app/reporte/[id].tsx`: detalle de un reporte.
- `src/app/(tabs)/perfil.tsx`: edición del perfil y cierre de sesión.
- `src/app/(auth)/login.tsx`, `src/app/(auth)/registro.tsx`: autenticación.
- `src/db/database.ts`: creación y migración de SQLite.
- `src/db/reportes.ts`: validaciones y operaciones CRUD limitadas por usuario.
- `src/db/auth.ts`: reglas de registro, sesión y bloqueo temporal.
- `src/security/`: hash de contraseña, token y almacenamiento seguro.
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
