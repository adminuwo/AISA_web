function stripTrailingSlash(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

export const DEFAULT_SITE_URL = 'https://aisa24.com';
export const DEFAULT_API_BASE_URL =
  'https://aisa24-backend.prouddune-b42384ed.centralindia.azurecontainerapps.io/api';
export const DEFAULT_ASSET_BASE_URL = 'https://aimall24.com';
export const DEFAULT_GOOGLE_CLIENT_ID =
  '743928421487-11ekdipsot3ai7elrfq6j90t2qiiu37f.apps.googleusercontent.com';

export const SITE_URL = stripTrailingSlash(
  process.env.NEXT_PUBLIC_SITE_URL || DEFAULT_SITE_URL
);

export const API_BASE_URL = stripTrailingSlash(
  process.env.NEXT_PUBLIC_API_BASE_URL || DEFAULT_API_BASE_URL
);

export const ASSET_BASE_URL = stripTrailingSlash(
  process.env.NEXT_PUBLIC_ASSET_BASE_URL || DEFAULT_ASSET_BASE_URL
);

export const GOOGLE_WEB_CLIENT_ID =
  (process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '').trim() ||
  DEFAULT_GOOGLE_CLIENT_ID;

