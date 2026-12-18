export interface PublicAccessConfig {
  demoUrl: string;
  liveUrl: string;
}

const readUrl = (value: string | undefined): string => {
  const trimmed = value?.trim();
  if (!trimmed) return '';
  try {
    const url = new URL(trimmed, window.location.origin);
    return url.toString().replace(/\/$/, '');
  } catch {
    return '';
  }
};

export const publicAccessConfig: PublicAccessConfig = {
  demoUrl: readUrl(import.meta.env.VITE_DEMO_APP_URL),
  liveUrl: readUrl(import.meta.env.VITE_LIVE_APP_URL),
};
