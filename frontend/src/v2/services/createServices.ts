import type { AppServices } from '../types';

export type AppMode = 'demo' | 'api';

export function getAppMode(): AppMode {
  const configured = import.meta.env.VITE_APP_MODE?.trim().toLowerCase();
  return configured === 'api' ? 'api' : 'demo';
}

export async function createServices(mode = getAppMode()): Promise<AppServices> {
  if (mode === 'demo') {
    const { createDemoServices } = await import('./demo');
    return createDemoServices();
  }
  const { createApiServices } = await import('./api');
  return createApiServices();
}
