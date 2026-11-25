# StrongSet

App de seguimiento de entrenamientos de fuerza, 100 % offline, construida con **Expo SDK 52 · React Native 0.76 · Expo Router v4 · TypeScript · Zustand**.

---

## Plataformas

| Plataforma | Almacenamiento | Bluetooth |
|---|---|---|
| iOS / Android (nativo) | SQLite (`expo-sqlite`) | `react-native-ble-plx` |
| Web (Vercel) | IndexedDB (`lib/database.web.ts`) | Web Bluetooth API (`navigator.bluetooth`) |

---

## Desarrollo local

```bash
# Instalar dependencias
npm install

# Iniciar Metro (nativo)
npx expo start

# Exportar web
npx expo export --platform web
# → genera la carpeta dist/

# Previsualizar la build web localmente
npx expo serve dist --port 3000
# Abre http://localhost:3000
```

---

## Despliegue en Vercel

### 1. Importa el repositorio

Ve a <https://vercel.com/import> y selecciona tu repositorio de GitHub/GitLab/Bitbucket.

### 2. Configuración de build

Vercel detecta automáticamente `vercel.json`. Si necesitas configurarlo manualmente:

| Campo | Valor |
|---|---|
| **Framework Preset** | Other |
| **Build Command** | `npx expo export --platform web` |
| **Output Directory** | `dist` |
| **Install Command** | `npm install` |
| **Node.js Version** | 18.x (recomendado) |

### 3. Variables de entorno

Ninguna. La app es 100 % offline, sin backend.

### 4. Rewrite para SPA

El fichero `vercel.json` ya incluye el rewrite necesario para que recargar rutas internas no devuelva 404:

```json
{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
```

---

## Probar en iPhone

### Safari (sin Garmin)

1. Despliega en Vercel y obtén tu URL HTTPS (p. ej. `https://strongset.vercel.app`).
2. Ábrela en Safari de iPhone.
3. Crea una rutina, registra series y verifica que al recargar los datos persisten.

### Bluefy (con Garmin vívactive 5)

> **Bluefy** es un navegador iOS con soporte nativo de Web Bluetooth.  
> Descárgalo gratis en la App Store.

**Pasos para probar el Garmin:**

1. En el Garmin vívactive 5: **Configuración › FC y energía corporal › Emitir FC → Activado**.
2. Abre Bluefy en el iPhone y navega a tu URL de Vercel.
3. Ve a la pestaña **Sensor de Pulso**.
4. Pulsa **«Buscar sensor de pulso»** → aparecerá el selector de dispositivos del sistema.
5. Selecciona tu Garmin de la lista y acepta.
6. Deberías ver los BPM en tiempo real en pantalla.

**Qué verificar manualmente (no se puede probar sin iPhone):**

- [ ] Los BPM se actualizan en tiempo real durante el entreno.
- [ ] Al bloquear y desbloquear la pantalla, el BPM se reanuda o aparece el botón «Volver a conectar».
- [ ] Si cancelas el selector, aparece el mensaje «Conexión cancelada por el usuario» y puedes volver a intentarlo.
- [ ] Sin Garmin conectado puedes igualmente iniciar, registrar y guardar un entreno.
- [ ] Al finalizar un entreno con Garmin, el resumen incluye FC media/máx/mín.

---

## Android (sin cambios)

```bash
# Compilar APK de debug
cd android
./gradlew assembleDebug

# Instalar en emulador/dispositivo
adb install app/build/outputs/apk/debug/app-debug.apk
```

---

## Archivos clave modificados para web

| Archivo | Motivo |
|---|---|
| `app.json` | Añadido bloque `"web": { "bundler": "metro", "output": "single" }` |
| `lib/database.ts` | Implementación SQLite nativa para iOS/Android |
| `lib/database.web.ts` | Implementación IndexedDB para Web con la misma interfaz pública |
| `app/(tabs)/garmin.tsx` | BLE separado por plataforma: `react-native-ble-plx` (nativo) vs `navigator.bluetooth` (web) |
| `app/(tabs)/settings.web.tsx` | Versión web sin `expo-file-system`/`expo-sharing`/`expo-document-picker`; usa `<a download>` e `<input type="file">` |
| `lib/bluetooth.web.ts` | Helpers Web Bluetooth reutilizables |
| `vercel.json` | Configuración de build y rewrite SPA |
| `README.md` | Este archivo |
