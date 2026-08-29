# Generar APK Android (BenfraEnglish)

El APK es un **contenedor** que abre la web desplegada en Vercel (misma app que en el navegador). Necesitas internet.

## Requisitos en tu PC (una sola vez)

1. **Node.js 20+** (ya lo tienes)
2. **Java JDK 17** — [Adoptium](https://adoptium.net/)
3. **Android Studio** — [developer.android.com/studio](https://developer.android.com/studio)
   - Al instalar, acepta el **Android SDK**
   - Variables de entorno (Windows):
     - `ANDROID_HOME` = `C:\Users\TU_USUARIO\AppData\Local\Android\Sdk`
     - Añade al PATH: `%ANDROID_HOME%\platform-tools` y `%ANDROID_HOME%\tools`

## 1. URL de producción en el APK

En `.env.local` (o antes de sincronizar):

```env
NEXT_PUBLIC_APP_URL=https://TU-URL.vercel.app
CAPACITOR_SERVER_URL=https://TU-URL.vercel.app
```

Debe ser la **misma URL** que usas en Vercel (sin `/` al final).

Sincronizar configuración con Android:

```bash
npm run cap:sync
```

## 2. Compilar APK de prueba (debug)

```bash
npm run apk:debug
```

El archivo queda en:

```
android\app\build\outputs\apk\debug\BenfraEnglish.apk
```

Ese `.apk` lo puedes enviar por **WhatsApp**, **Drive** o **correo** para que lo instalen.

## 3. Instalar en el teléfono

1. Copia `BenfraEnglish.apk` al Android
2. Abre el archivo
3. Si pide permiso: **Instalar apps desconocidas** → permitir para Chrome/Archivos
4. Instalar → Abrir **BenfraEnglish**

## 4. Alternativa: Android Studio

```bash
npm run cap:open
```

En Android Studio: **Build → Build Bundle(s) / APK(s) → Build APK(s)**.

## 5. APK para publicar en Play Store (opcional)

Requiere **keystore** y firma release. Para repartir solo entre profesores y director, el **APK debug** suele bastar.

```bash
npm run apk:release
```

(Sin keystore configurado, release puede fallar; usa debug para distribución interna.)

## Credenciales

| Rol | Entrada en la app |
|-----|-------------------|
| Director | Login personal (correo + contraseña) |
| Profesor | Mismo login |
| Estudiante | Portal estudiante (cédula + PIN) |

## Actualizar la app

Cuando cambies código en Vercel (`git push`), **no hace falta nuevo APK**: al abrir la app se carga la web actualizada.

Solo vuelve a generar APK si cambias:
- nombre del paquete
- icono / splash
- URL base (`CAPACITOR_SERVER_URL`)

## Comandos útiles

| Comando | Qué hace |
|---------|----------|
| `npm run cap:sync` | Copia config y plugins a `android/` |
| `npm run cap:open` | Abre el proyecto en Android Studio |
| `npm run apk:debug` | Genera `app-debug.apk` |
