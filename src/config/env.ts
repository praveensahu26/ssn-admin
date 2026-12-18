interface AppEnv {
  VITE_API_BASE_URL: string;
  VITE_APP_NAME: string;
  VITE_CONNECTYCUBE_APP_ID: string;
  VITE_CONNECTYCUBE_AUTH_KEY: string;
  VITE_CONNECTYCUBE_API_KEY: string;
}

function readEnv(): AppEnv {
  const rawBase = (import.meta.env.VITE_API_BASE_URL?.trim() || 'http://localhost:8000/v1').replace(/\/+$/, '');
  // Accept both ".../v1" and "..." so deployments don't 404 when the env omits /v1.
  const base = /\/v1$/.test(rawBase) ? rawBase : `${rawBase}/v1`;
  const name = import.meta.env.VITE_APP_NAME;

  return {
    VITE_API_BASE_URL: base,
    VITE_APP_NAME: name ?? 'SSN Admin',
    VITE_CONNECTYCUBE_APP_ID: import.meta.env.VITE_CONNECTYCUBE_APP_ID || '',
    VITE_CONNECTYCUBE_AUTH_KEY: import.meta.env.VITE_CONNECTYCUBE_AUTH_KEY || '',
    VITE_CONNECTYCUBE_API_KEY: import.meta.env.VITE_CONNECTYCUBE_API_KEY || '',
  };
}

export const env: AppEnv = readEnv();

