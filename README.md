# Plaza — Frontend React (Solo Cliente)

Aplicación frontend modular en **React + JavaScript puro + Vite** diseñada para probar interacciones entre participantes (muro general público y mensajería privada) y prepararse para conectar un backend REST independiente en Node.js + Express.

## 1. Arquitectura y Separación de Capas

- **`src/data/`**: Datos iniciales de prueba (usuarios, publicaciones, conversaciones y mensajes).
- **`src/utils/`**: Utilidades puras (`dateFormat.js`, `idGenerator.js`, `storage.js`).
- **`src/services/`**: Fachada única que alterna entre:
  - `src/services/mock/*`: Implementación asíncrona respaldada por `localStorage`.
  - `src/services/api/*`: Cliente HTTP reutilizable (`httpClient.js`) con `fetch` leyendo `VITE_API_URL`.
- **`src/context/`**: `ActiveUserContext.jsx` centraliza el participante activo y la selección inicial.
- **`src/hooks/`**: Hooks de dominio (`useUsers`, `usePosts`, `useMessaging`, `useConfirm`).
- **`src/components/`**: Presentación pura organizada en `common`, `layout`, `users`, `feed` y `chat`.
- **`src/pages/`**: Pantallas principales (`FeedPage`, `MessagesPage`, `ParticipantsPage`).

Ningún componente visual accede directamente a `localStorage` ni realiza peticiones `fetch`.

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

## 3. Contrato Previsto para la API REST

Configurar en `.env`:
```env
VITE_API_URL=https://tu-backend.onrender.com
VITE_USE_MOCK=false
```

Endpoints esperados por `src/services/api/`:
- **Participantes / Usuarios**: `GET /api/users`, `GET /api/users/:id`, `POST /api/participants`, `DELETE /api/participants/:id`
- **Publicaciones**: `GET /api/posts`, `POST /api/posts`, `PATCH /api/posts/:id`, `DELETE /api/posts/:id`
- **Conversaciones**: `GET /api/conversations?userId=:userId`, `GET /api/conversations/:id`, `POST /api/conversations`, `PATCH /api/conversations/:id/read`
- **Mensajes**: `GET /api/conversations/:id/messages`, `POST /api/conversations/:id/messages`, `GET /api/messages/unread?userId=:userId`, `DELETE /api/messages/:id`

## 4. Despliegue Estático (Render)

- **Build Command**: `npm run build`
- **Publish Directory**: `dist`
- **Rewrite Rule (SPA)**: `/*` -> `/index.html` (Rewrite)
