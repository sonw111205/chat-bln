const apiHost = typeof window !== 'undefined' && window.location.hostname
  ? window.location.hostname
  : 'localhost';

export const environment = {
  production: false,
  apiUrl: `http://${apiHost}:8088/api`,
  wsUrl: `http://${apiHost}:8088/ws`
};
