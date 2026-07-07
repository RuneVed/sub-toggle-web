import type { ProviderAction } from './ProviderAdapter';
import { isHttpsUrl } from './urlGuard';

export const runAction = (action: ProviderAction): void => {
  if (action.kind === 'deepLink') {
    if (!isHttpsUrl(action.url)) {
      console.warn('[actions] blocked non-https URL:', action.url);
      return;
    }
    window.open(action.url, '_blank', 'noopener');
  }
};
