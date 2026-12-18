# Plaza — Frontend React (Solo Cliente)

Aplicación frontend modular desarrollada con **React + JavaScript puro + Vite**. La autenticación de participantes se conecta al backend REST; el muro, las conversaciones y los mensajes siguen funcionando con datos simulados en el navegador.

## 1. Arquitectura y Separación de Capas

- **`src/data/`**: Datos iniciales de prueba (usuarios, publicaciones, conversaciones y mensajes).
- **`src/utils/`**: Utilidades puras (`dateFormat.js`, `idGenerator.js`, `storage.js`).
- **`src/services/`**: Cliente HTTP con `credentials: 'include'` para autenticación y servicios mock para publicaciones, conversaciones y mensajes.
- **`src/context/`**: `ActiveUserContext.jsx` restaura y mantiene la cuenta autenticada en memoria.
- **`src/hooks/`**: Hooks de dominio (`useUsers`, `usePosts`, `useMessaging`, `useConfirm`).
- **`src/components/`**: Componentes de presentación organizados en `common`, `layout`, `users`, `feed` y `chat`.
- **`src/pages/`**: Pantallas principales (`FeedPage`, `MessagesPage`, `ParticipantsPage`).

Los componentes visuales no acceden directamente a `localStorage` ni realizan peticiones `fetch`. La credencial privada no se persiste en el navegador.

## 2. Modelos de Datos

### Participante / Usuario (`User`)

```json
{
  "id": "usr_01",
  "name": "Sofía Mendoza",
  "username": "sofia.mendoza"
}
```

### Publicación (`Post`)

```json
{
  "id": "post_104",
  "authorId": "usr_04",
  "content": "Texto público del muro...",
  "createdAt": "2026-12-16T10:45:00.000Z",
  "updatedAt": null
}
```

### Conversación Privada (`Conversation`)

```json
{
  "id": "conv_01",
  "participantIds": ["usr_01", "usr_02"],
  "createdAt": "2026-12-15T19:00:00.000Z",
  "updatedAt": "2026-12-16T09:50:00.000Z"
}
```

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

## 3. Autenticación con la API REST

Configurar la URL del backend en el archivo `.env`:

```env
VITE_API_URL=http://localhost:4000
```

La aplicación utiliza los siguientes endpoints de sesión:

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

El backend genera una credencial privada aleatoria y establece una cookie de sesión `HttpOnly`. La credencial se devuelve una sola vez y debe mostrarse al usuario para que pueda conservarla. No se almacena en el navegador.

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

El backend establece la cookie de sesión `HttpOnly`.

### Restauración de sesión

`GET /api/participants/me`

Permite recuperar el participante autenticado mediante la cookie de sesión existente.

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

Este endpoint no devuelve la credencial privada ni modifica la cookie de sesión.

### Recuperación del token CSRF

`GET /api/participants/sessions/csrf`

Permite recuperar un token CSRF cuando existe una sesión válida.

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

Envía el token CSRF mediante el encabezado:

```http
X-CSRF-Token: token-csrf
```

Respuesta HTTP `200`:

```json
{
  "success": true,
  "data": {
    "expiresAt": "fecha ISO-8601"
  }
}
```

La actividad renueva el tiempo de expiración de la sesión.

### Cierre de sesión

`DELETE /api/participants/sessions`

Envía el token CSRF mediante `X-CSRF-Token`.

Respuesta HTTP `204`, sin contenido.

El backend revoca la sesión y elimina la cookie correspondiente.

### Consideraciones de seguridad

- Las peticiones HTTP incluyen las cookies mediante `credentials: 'include'`.
- El token CSRF se mantiene únicamente en memoria.
- Las operaciones protegidas utilizan el encabezado `X-CSRF-Token`.
- Si una sesión válida ya existe, la aplicación restaura automáticamente la cuenta al iniciar.
- La sesión utiliza expiración deslizante de una hora de inactividad.
- La cookie es `HttpOnly`, por lo que JavaScript no puede leer directamente su contenido.
- El backend debe permitir el origen exacto del frontend y habilitar credenciales CORS. No puede utilizar `Access-Control-Allow-Origin: *` para estas peticiones.

**Importante:** las respuestas de la API utilizan el envoltorio `{ success, data }`. Los datos del participante, la credencial y el token CSRF se encuentran dentro de `data`.

## 4. Funcionalidades Simuladas

Las siguientes funcionalidades continúan utilizando `localStorage` y no se envían al backend:

- Publicaciones del muro.
- Directorio de participantes de prueba.
- Conversaciones privadas.
- Mensajes privados.

El participante autenticado mediante el backend se combina con el directorio de prueba para permitir la autoría y probar las pantallas actuales.

Cambiar de cuenta requiere cerrar la sesión actual y autenticarse nuevamente con otro apodo y su credencial privada.

Estas funcionalidades deberán conectarse progresivamente a la API cuando se implementen sus respectivos endpoints en el backend.

## 5. Despliegue Estático (Render)

Configuración para publicar el frontend como sitio estático:

- **Build Command:** `npm run build`
- **Publish Directory:** `dist`
- **Rewrite Rule (SPA):** `/*` → `/index.html` (Rewrite)

Para producción, configurar `VITE_API_URL` con la URL pública del backend.

El backend también deberá configurar correctamente el origen del frontend, CORS, cookies seguras y los secretos de producción.
