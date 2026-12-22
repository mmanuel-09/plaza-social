// Dejamos `.js` para que funcione tanto si `config.js` sigue en JS como si ya lo pasaste a `config.ts`
// (TypeScript con `moduleResolution: "bundler"` y Vite resuelven ambos casos).
import { API_BASE_URL } from '../config.js';

// En modo `strict`, las propiedades de la clase deben declararse con su tipo antes del constructor.
export class ApiError extends Error {
  status: number;
  details: unknown;

  constructor(message: string, status: number = 500, details: unknown = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

// Unión literal: solo acepta estos 4 verbos HTTP.
export type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'DELETE';

export interface RequestOptions {
  method?: HttpMethod;
  headers?: Record<string, string>; // Objeto con claves y valores de tipo string
  body?: unknown; // Cualquier dato serializable a JSON
}

// Type guard: si devuelve `true`, TypeScript sabe que `value` es un objeto no nulo
// y te deja leer propiedades como `.success`, `.message` o `.error`.
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

// Variante que estrecha a `object` (incluye objetos comunes y arreglos).
function isObject(value: unknown): value is object {
  return typeof value === 'object' && value !== null;
}

/**
 * Valida `{ success: true, data: ... }` y devuelve `data` tipado como `T`.
 * `<T extends object = Record<string, unknown>>` garantiza que `T` sea un objeto o arreglo,
 * coherente con la comprobación en tiempo de ejecución.
 */
export function unwrapApiData<T extends object = Record<string, unknown>>(
  payload: unknown,
  resource: string,
): T {
  if (
    !isRecord(payload) ||
    payload.success !== true ||
    !isObject(payload.data)
  ) {
    throw new ApiError(
      `El servidor devolvió una respuesta de ${resource} inválida.`,
      502,
      payload,
    );
  }

  return payload.data as T;
}

/**
 * Cliente HTTP reutilizable basado en Fetch API.
 * Centraliza la URL base, encabezados JSON, manejo de errores y parseo de respuestas.
 */
async function request<T = unknown>(
  endpoint: string,
  options: RequestOptions = {},
): Promise<T> {
  if (!API_BASE_URL) {
    throw new ApiError(
      'VITE_API_URL no está configurado. Define la URL del backend en tu archivo .env.',
      0,
    );
  }

  const normalizedPath = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = `${API_BASE_URL}${normalizedPath}`;

  const headers: Record<string, string> = {
    ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...(options.headers || {}),
  };

  // `RequestInit` y `Response` ya vienen en la librería DOM del `tsconfig.json`.
  const config: RequestInit = {
    method: options.method || 'GET',
    headers,
    credentials: 'include',
  };

  if (options.body !== undefined) {
    config.body = JSON.stringify(options.body);
  }

  let response: Response;
  try {
    response = await fetch(url, config);
  } catch (networkError) {
    // En `strict`, las variables del `catch` son `unknown`; `ApiError.details` las acepta tal cual.
    throw new ApiError(
      'No se pudo conectar con el servidor REST. Verifica que el backend esté activo y permita CORS.',
      0,
      networkError,
    );
  }

  const contentType = response.headers.get('content-type') || '';
  const responseText = response.status === 204 ? '' : await response.text();
  // `payload` arranca como `unknown` hasta verificar si llegó JSON válido, texto o vacío.
  let payload: unknown = responseText;

  if (responseText && contentType.includes('application/json')) {
    try {
      payload = JSON.parse(responseText);
    } catch (parseError) {
      throw new ApiError(
        'El servidor devolvió una respuesta JSON inválida.',
        response.status,
        parseError,
      );
    }
  } else if (!responseText) {
    payload = null;
  }

  if (!response.ok) {
    // Verifica en ejecución que `message` o `error` sean strings no vacíos antes de construir `ApiError`.
    const message =
      isRecord(payload) && typeof payload.message === 'string' && payload.message
        ? payload.message
        : isRecord(payload) && typeof payload.error === 'string' && payload.error
          ? payload.error
          : `Error HTTP ${response.status} al consultar ${normalizedPath}`;
    throw new ApiError(message, response.status, payload);
  }

  return payload as T;
}

// `Omit` quita `method` y `body` de `RequestOptions` para evitar pasarlos por error en `get` o `delete`.
type HttpCallOptions = Omit<RequestOptions, 'method' | 'body'>;

export const httpClient = {
  get: <T = unknown>(endpoint: string, options: HttpCallOptions = {}): Promise<T> =>
    request<T>(endpoint, { ...options, method: 'GET' }),
  post: <T = unknown>(
    endpoint: string,
    body?: unknown,
    options: HttpCallOptions = {},
  ): Promise<T> => request<T>(endpoint, { ...options, method: 'POST', body }),
  patch: <T = unknown>(
    endpoint: string,
    body?: unknown,
    options: HttpCallOptions = {},
  ): Promise<T> => request<T>(endpoint, { ...options, method: 'PATCH', body }),
  delete: <T = unknown>(endpoint: string, options: HttpCallOptions = {}): Promise<T> =>
    request<T>(endpoint, { ...options, method: 'DELETE' }),
};