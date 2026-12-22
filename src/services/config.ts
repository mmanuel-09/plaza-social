// Tipo de unión literal (de "Everyday Types"):
// en lugar de permitir cualquier texto (`string`), limita `SERVICE_MODE` a estos 3 valores exactos.
export type ServiceMode = 'hybrid' | 'api' | 'mock';

/**
 * Configuración centralizada de la capa de servicios.
 * La autenticación, las publicaciones y la mensajería privada utilizan el backend.
 * Las funcionalidades auxiliares todavía pueden usar servicios simulados.
 */

// `String(...)` asegura en tiempo de ejecución que siempre sea un texto
// y evita que el `any` que trae `import.meta.env` de Vite se propague a `API_BASE_URL`.
export const API_BASE_URL: string = String(import.meta.env.VITE_API_URL || '').replace(
  /\/+$/,
  '',
);

// Tipos primitivos explícitos (`boolean` y `number`):
// en realidad TypeScript ya los infiere solos, pero escribirlos hace más clara la lectura del contrato.
export const USE_MOCK_SERVICES: boolean = true;

// Si más adelante cambias este valor a 'api' o 'mock' compila sin problema;
// si escribes un error de tipeo como 'hibrido', `tsc` te frena enseguida.
export const SERVICE_MODE: ServiceMode = 'hybrid';

/**
 * Latencia artificial mínima (ms) para simular asincronía realista en modo mock.
 */
export const MOCK_DELAY_MS: number = 120;