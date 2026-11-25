function resolveProductionEndpoints(): { apiUrl: string; wsUrl: string } {
  if (typeof window === 'undefined') {
    return {
      apiUrl: 'http://localhost:8088/api',
      wsUrl: 'http://localhost:8088/ws'
    };
  }

  // Khi chạy ng serve trực tiếp ở cổng 4200 thì gọi sang cổng 8088;
  // khi chạy production qua Nginx (cổng 80 / 443 / domain) thì đi cùng origin (/api, /ws)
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

const endpoints = resolveProductionEndpoints();

export const environment = {
  production: true,
  apiUrl: endpoints.apiUrl,
  wsUrl: endpoints.wsUrl
};
