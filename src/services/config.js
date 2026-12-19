/**
 * Configuración centralizada de la capa de servicios.
 * La autenticación, las publicaciones y la mensajería privada utilizan el backend.
 * Las funcionalidades auxiliares todavía pueden usar servicios simulados.
 */
export const API_BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

export const USE_MOCK_SERVICES = true;
export const SERVICE_MODE = 'hybrid';

/**
 * Latencia artificial mínima (ms) para simular asincronía realista en modo mock.
 */
export const MOCK_DELAY_MS = 120;
