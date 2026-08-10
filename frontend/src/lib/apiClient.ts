import axios, { AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from 'axios';
import type { ApiEnvelope, ApiErrorBody } from '@/types/api';

const BASE_URL = import.meta.env.VITE_API_URL ?? '/api';

/**
 * The access token is held in a module variable, never in localStorage.
 *
 * localStorage is readable by any script on the origin, so an XSS payload can
 * exfiltrate a token stored there. Memory storage means a token dies with the
 * tab, and the refresh cookie (httpOnly, SameSite=Strict) restores the session
 * on reload without ever being visible to JavaScript.
 */
let accessToken: string | null = null;
let onSessionLost: (() => void) | null = null;

export const setAccessToken = (token: string | null): void => {
  accessToken = token;
};

export const getAccessToken = (): string | null => accessToken;

export const setSessionLostHandler = (handler: (() => void) | null): void => {
  onSessionLost = handler;
};

/** Read back the CSRF cookie the server set, to echo it in a header. */
const readCsrfToken = (): string | null => {
  const match = document.cookie.match(/(?:^|;\s*)wb_csrf=([^;]*)/);
  return match?.[1] ? decodeURIComponent(match[1]) : null;
};

export const api: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  // Required for the httpOnly refresh cookie to be sent.
  withCredentials: true,
  timeout: 30_000,
});

const MUTATING = new Set(['post', 'put', 'patch', 'delete']);

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (accessToken) {
    config.headers.set('Authorization', `Bearer ${accessToken}`);
  }
  // The double-submit half of the CSRF defence.
  if (MUTATING.has((config.method ?? 'get').toLowerCase())) {
    const csrf = readCsrfToken();
    if (csrf) config.headers.set('X-CSRF-Token', csrf);
  }
  return config;
});

/**
 * A single in-flight refresh, shared by every request that got a 401. Without
 * this, five parallel requests expiring together would fire five refreshes and
 * rotate the token out from under each other.
 */
let refreshPromise: Promise<string | null> | null = null;

const refreshAccessToken = async (): Promise<string | null> => {
  refreshPromise ??= (async () => {
    try {
      const { data } = await axios.post<ApiEnvelope<{ accessToken: string }>>(
        `${BASE_URL}/auth/refresh`,
        {},
        {
          withCredentials: true,
          headers: { 'X-CSRF-Token': readCsrfToken() ?? '' },
        },
      );
      accessToken = data.data.accessToken;
      return accessToken;
    } catch {
      accessToken = null;
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
};

interface RetriableConfig extends InternalAxiosRequestConfig {
  _retried?: boolean;
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiErrorBody>) => {
    const config = error.config as RetriableConfig | undefined;
    const status = error.response?.status;
    const code = error.response?.data?.error?.code;

    // Only an expired token is worth retrying. A 401 from bad credentials or a
    // revoked session must surface immediately, or login would loop.
    const isRetriableAuthFailure =
      status === 401 &&
      code !== 'UNAUTHORIZED' &&
      config &&
      !config._retried &&
      !config.url?.includes('/auth/login') &&
      !config.url?.includes('/auth/refresh');

    if (isRetriableAuthFailure) {
      config._retried = true;
      const token = await refreshAccessToken();
      if (token) {
        config.headers.set('Authorization', `Bearer ${token}`);
        return api.request(config);
      }
      onSessionLost?.();
    } else if (status === 401 && !config?.url?.includes('/auth/')) {
      onSessionLost?.();
    }

    return Promise.reject(error);
  },
);

export interface NormalisedError {
  message: string;
  code: string;
  status: number;
  /** Per-field messages from a 422, keyed by field name. */
  fieldErrors: Record<string, string>;
}

/**
 * Turns anything thrown by axios into one predictable shape, so components
 * never have to reach into `err.response.data.error` themselves.
 */
export const toApiError = (error: unknown): NormalisedError => {
  if (axios.isAxiosError<ApiErrorBody>(error)) {
    const body = error.response?.data;
    const fieldErrors: Record<string, string> = {};

    for (const detail of body?.error?.details ?? []) {
      fieldErrors[detail.field] ??= detail.message;
    }

    if (body?.error) {
      return {
        message: body.error.message,
        code: body.error.code,
        status: error.response?.status ?? 0,
        fieldErrors,
      };
    }

    if (error.code === 'ECONNABORTED') {
      return {
        message: 'The request timed out. Please check your connection and try again.',
        code: 'TIMEOUT',
        status: 0,
        fieldErrors,
      };
    }

    return {
      message: 'Could not reach the server. Please check your connection.',
      code: 'NETWORK_ERROR',
      status: error.response?.status ?? 0,
      fieldErrors,
    };
  }

  return {
    message: error instanceof Error ? error.message : 'Something went wrong.',
    code: 'UNKNOWN',
    status: 0,
    fieldErrors: {},
  };
};
