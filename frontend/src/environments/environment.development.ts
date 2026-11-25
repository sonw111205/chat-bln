function resolveDevEndpoints(): { apiUrl: string; wsUrl: string } {
  if (typeof window === 'undefined') {
    return {
      apiUrl: 'http://localhost:8088/api',
      wsUrl: 'http://localhost:8088/ws'
    };
  }

  if (window.location.port === '4200') {
    const host = window.location.hostname || 'localhost';
    return {
      apiUrl: `${window.location.protocol}//${host}:8088/api`,
      wsUrl: `${window.location.protocol}//${host}:8088/ws`
    };
  }

  return {
    apiUrl: `${window.location.origin}/api`,
    wsUrl: `${window.location.origin}/ws`
  };
}

const endpoints = resolveDevEndpoints();

export const environment = {
  production: false,
  apiUrl: endpoints.apiUrl,
  wsUrl: endpoints.wsUrl
};
