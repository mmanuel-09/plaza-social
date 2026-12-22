# Plaza — Frontend React + TypeScript

Aplicación frontend modular desarrollada con **React + TypeScript (modo estricto) + Vite**. Consume una API REST externa con autenticación basada en cookies `HttpOnly` y protección CSRF, y mantiene una capa de servicios desacoplada (`api/` y `mock/`) controlada por `SERVICE_MODE` para soportar operación real e híbrida.

## 1. Stack y Convenciones de TypeScript

- **React** + **Vite** + **React Router** (`BrowserRouter`).
- **TypeScript en modo estricto** (`tsconfig.json`: `"strict": true`, `"allowJs": false`, `"noEmit": true`, `"target": "ES2022"`, `"jsx": "react-jsx"`, `"moduleResolution": "bundler"`).
- Todo el código dentro de `src/` usa extensiones `.ts` / `.tsx`, con punto de entrada en `index.html` → `/src/main.tsx`.
- Los imports internos siguen la convención ESM de TypeScript usando la extensión `.js`.
- Validación de tipos y build separados: `tsc --noEmit` chequea los contratos estáticos y Vite genera el bundle JavaScript final en `dist/`.

## 2. Arquitectura y Separación de Capas

- **`src/types/`**: Contratos de dominio (`models.ts`) y tipos de peticiones/respuestas de la API (`api.ts`).
- **`src/data/`**: Datos iniciales de prueba en TypeScript (`mockUsers.ts`, `mockPosts.ts`, `mockConversations.ts`, `mockMessages.ts`).
- **`src/utils/`**: Utilidades puras (`dateFormat.ts`, `idGenerator.ts`, `storage.ts`).
- **`src/services/`**:
  - `config.ts` e `index.ts`: Selección de modo de servicio (`SERVICE_MODE`, incluyendo modo `'hybrid'`) y punto único de exportación.
  - `api/`: Cliente HTTP con `credentials: 'include'` (`httpClient.ts`) y adaptadores REST (`userApi.ts`, `postApi.ts`, `conversationApi.ts`, `messageApi.ts`).
  - `mock/`: Persistencia local simulada (`mockDb.ts`, `userMock.ts`, `postMock.ts`, `conversationMock.ts`, `messageMock.ts`).
- **`src/context/`**:
  - `ActiveUserContext.tsx`: Restaura y mantiene en memoria la cuenta autenticada, el token CSRF y la credencial recién emitida.
  - `NotificationsContext.tsx`: Gestiona las notificaciones y el estado de la conversación abierta en pantalla.
- **`src/hooks/`**: Hooks de dominio (`useUsers.ts`, `usePosts.ts`, `useMessaging.ts`, `useRecentConversations.ts`, `useConfirm.ts`).
- **`src/components/`**: Componentes de presentación agrupados por dominio:
  - `common/`: `Avatar.tsx`, `ConfirmModal.tsx`, `EmptyState.tsx`, `ErrorBanner.tsx`, `LoadingState.tsx`, `MessageToast.tsx`.
  - `layout/`: `AppShell.tsx`, `Sidebar.tsx`.
  - `users/`: `ParticipantCard.tsx`, `ParticipantSelectorScreen.tsx`, `ParticipantSwitcherModal.tsx`.
  - `feed/`: `PostCard.tsx`, `PostComposer.tsx`, `PostList.tsx`.
  - `chat/`: `ChatWindow.tsx`, `ConversationSidebar.tsx`, `MessageBubble.tsx`.
- **`src/pages/`**: Pantallas principales (`FeedPage.tsx`, `MessagesPage.tsx`, `ParticipantsPage.tsx`).
- **Entrada:** `App.tsx`, `main.tsx` e `index.css`.

Los componentes visuales no acceden directamente a `localStorage` ni realizan peticiones `fetch`. La credencial privada no se almacena en el navegador.

## 3. Modelos de Datos (`src/types/models.ts`)

### Participante / Usuario (`User`)

```json
{
  "id": "usr_01",
  "name": "Sofía Mendoza",
  "username": "sofia.mendoza",
  "createdAt": "2026-12-22T14:08:29.660Z"
}
```

> `createdAt` viene en las respuestas de listado/registro y puede omitirse en `GET /api/participants/me`.

### Publicación (`Post`)

```json
{
  "id": "post_104",
  "authorId": "usr_04",
  "authorName": "Sofía Mendoza",
  "content": "Texto público del muro...",
  "createdAt": "2026-12-16T10:45:00.000Z",
  "updatedAt": null
}
```

> `authorName` es opcional.

### Conversación Privada (`Conversation`)

```json
{
  "id": "conv_01",
  "participantIds": ["usr_01", "usr_02"],
  "createdAt": "2026-12-15T19:00:00.000Z",
  "updatedAt": "2026-12-16T09:50:00.000Z",
  "unreadCount": 0,
  "lastMessage": null
}
```

> `unreadCount` y `lastMessage` son opcionales.

### Mensaje Privado (`Message`)

```json
{
  "id": "msg_01",
  "conversationId": "conv_01",
  "senderId": "usr_01",
  "content": "Mensaje privado...",
  "createdAt": "2026-12-15T19:05:00.000Z",
  "readBy": ["usr_01"]
}
```

## 4. API REST y Autenticación

Configurar la URL del backend en `.env`:

```env
VITE_API_URL=http://localhost:4000
```

Las respuestas de la API utilizan el envoltorio `{ success, data }`. Los datos del participante, la credencial y el token CSRF viajan dentro de `data`.

### Registro

`POST /api/participants`

Envía:

```json
{
  "name": "Sofía Mendoza",
  "username": "sofia.mendoza"
}
```

Respuesta HTTP `201`:

```json
{
  "success": true,
  "data": {
    "participant": {
      "id": "identificador",
      "name": "Sofía Mendoza",
      "username": "sofia.mendoza",
      "createdAt": "fecha ISO-8601"
    },
    "credential": "credencial-privada-generada",
    "csrfToken": "token-csrf"
  }
}
```

El backend genera una credencial privada aleatoria y establece una cookie de sesión `HttpOnly`. La credencial se muestra una sola vez para que el usuario la guarde y no se persiste en el navegador.

### Inicio de sesión

`POST /api/participants/sessions`

Envía:

```json
{
  "username": "sofia.mendoza",
  "credential": "credencial-privada"
}
```

Respuesta HTTP `200`:

```json
{
  "success": true,
  "data": {
    "participant": {
      "id": "identificador",
      "name": "Sofía Mendoza",
      "username": "sofia.mendoza",
      "createdAt": "fecha ISO-8601"
    },
    "csrfToken": "token-csrf"
  }
}
```

### Restauración de sesión

`GET /api/participants/me`

Recupera el participante autenticado mediante la cookie de sesión existente. Si no hay sesión activa, el servidor responde `401` (esperado antes de iniciar sesión).

Respuesta HTTP `200`:

```json
{
  "success": true,
  "data": {
    "participant": {
      "id": "identificador",
      "name": "Sofía Mendoza",
      "username": "sofia.mendoza"
    }
  }
}
```

### Listado de participantes

`GET /api/participants`

Devuelve los participantes registrados (sin exponer credenciales ni hashes).

Respuesta HTTP `200`:

```json
{
  "success": true,
  "data": {
    "participants": [
      {
        "id": "identificador",
        "name": "Sofía Mendoza",
        "username": "sofia.mendoza",
        "createdAt": "fecha ISO-8601"
      }
    ]
  }
}
```

### Recuperación del token CSRF

`GET /api/participants/sessions/csrf`

Respuesta HTTP `200`:

```json
{
  "success": true,
  "data": {
    "csrfToken": "token-csrf"
  }
}
```

### Registro de actividad

`POST /api/participants/sessions/activity`

Envía el encabezado `X-CSRF-Token: token-csrf`.

Respuesta HTTP `200`:

```json
{
  "success": true,
  "data": {
    "expiresAt": "fecha ISO-8601"
  }
}
```

### Cierre de sesión

`DELETE /api/participants/sessions`

Envía el encabezado `X-CSRF-Token: token-csrf`. Responde HTTP `204` sin contenido, revoca la sesión y elimina la cookie.

### Consideraciones de seguridad

- Las peticiones HTTP incluyen las cookies mediante `credentials: 'include'`.
- El token CSRF se mantiene únicamente en memoria y se envía en `X-CSRF-Token` en las operaciones protegidas.
- La cookie de sesión es `HttpOnly`, por lo que JavaScript no puede leer su contenido.
- La sesión utiliza expiración deslizante de una hora de inactividad.
- El backend debe autorizar el origen exacto del frontend (sin barra final ni `*`) y habilitar credenciales CORS.

## 5. Modo Híbrido y Datos Locales

Según el valor de `SERVICE_MODE` en `src/services/config.ts`:

- La autenticación, la sesión y las publicaciones del muro utilizan la API REST conectada a MongoDB Atlas.
- En modo `'hybrid'`, los datos de prueba locales (`localStorage`) conviven con la cuenta autenticada y permiten restaurar los datos simulados desde `/participantes` sin afectar las publicaciones guardadas en MongoDB.
- Los adaptadores tipados en `src/services/api/` (`userApi.ts`, `postApi.ts`, `conversationApi.ts`, `messageApi.ts`) permiten conectar de forma desacoplada cada módulo con el backend real.

Cambiar de cuenta requiere cerrar la sesión actual e iniciar sesión nuevamente con otro apodo y su credencial privada.

## 6. Comandos Útiles

```bash
# Servidor local de desarrollo
npm run dev

# Verificación de tipos TypeScript (sin emitir archivos)
npm run lint

# Build de producción en dist/
npm run build

# Vista previa local del build de producción
npm run preview
```

## 7. Despliegue en Producción

- **Frontend (Vercel):**
  - **Build Command:** `npm run build`
  - **Output Directory:** `dist`
  - **Variable de entorno:** `VITE_API_URL=https://tu-backend.onrender.com`
  - **Rutas SPA:** redirigir las rutas de la app a `/index.html`.
- **Backend (Render) y base de datos (MongoDB Atlas):**
  - Configurar el origen exacto del frontend en CORS (`https://tu-frontend.vercel.app`), cookies seguras (`Secure`, `SameSite=None` para dominios cruzados) y secretos de producción.
  - En el plan gratuito de Render el servicio entra en reposo tras ~15 minutos sin actividad; la primera petición luego de ese período puede tardar unos segundos mientras despierta.