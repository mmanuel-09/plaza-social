import { API_BASE_URL } from '../config.js';

export class ApiError extends Error {
  constructor(message, status = 500, details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

export function unwrapApiData(payload, resource) {
  if (
    !payload ||
    payload.success !== true ||
    !payload.data ||
    typeof payload.data !== 'object'
  ) {
    throw new ApiError(
      `El servidor devolvió una respuesta de ${resource} inválida.`,
      502,
      payload
    );
  }

  return payload.data;
}

/**
 * Cliente HTTP reutilizable basado en Fetch API.
 * Centraliza la URL base, encabezados JSON, manejo de errores y parseo de respuestas.
 */
async function request(endpoint, options = {}) {
  if (!API_BASE_URL) {
    throw new ApiError(
      'VITE_API_URL no está configurado. Define la URL del backend en tu archivo .env.',
      0
    );
  }

  const normalizedPath = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = `${API_BASE_URL}${normalizedPath}`;

  const headers = {
    ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...(options.headers || {}),
  };

  const config = {
    method: options.method || 'GET',
    headers,
    credentials: 'include',
  };

  if (options.body !== undefined) {
    config.body = JSON.stringify(options.body);
  }

  let response;
  try {
    response = await fetch(url, config);
  } catch (networkError) {
    throw new ApiError(
      'No se pudo conectar con el servidor REST. Verifica que el backend esté activo y permita CORS.',
      0,
      networkError
    );
  }

  const contentType = response.headers.get('content-type') || '';
  const responseText = response.status === 204 ? '' : await response.text();
  let payload = responseText;

  if (responseText && contentType.includes('application/json')) {
    try {
      payload = JSON.parse(responseText);
    } catch (parseError) {
      throw new ApiError('El servidor devolvió una respuesta JSON inválida.', response.status, parseError);
    }
  } else if (!responseText) {
    payload = null;
  }

  if (!response.ok) {
    const message =
      (payload && typeof payload === 'object' && (payload.message || payload.error)) ||
      `Error HTTP ${response.status} al consultar ${normalizedPath}`;
    throw new ApiError(message, response.status, payload);
  }

  return payload;
}

export const httpClient = {
  get: (endpoint, options = {}) => request(endpoint, { ...options, method: 'GET' }),
  post: (endpoint, body, options = {}) =>
    request(endpoint, { ...options, method: 'POST', body }),
  patch: (endpoint, body, options = {}) =>
    request(endpoint, { ...options, method: 'PATCH', body }),
  delete: (endpoint, options = {}) => request(endpoint, { ...options, method: 'DELETE' }),
};
