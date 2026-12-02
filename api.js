/**
 * Единственная точка взаимодействия с бэкендом.
 * Использует JSONP — гарантированно обходит CORS с GitHub Pages.
 */
const Api = (() => {
  let callbackCounter = 0;

  function call(action, payload = {}) {
    return new Promise((resolve, reject) => {
      callbackCounter += 1;
      const callbackName = `__gsCallback_${Date.now()}_${callbackCounter}`;

      const url = new URL(window.APP_CONFIG.API_URL);
      url.searchParams.set('action', action);
      url.searchParams.set('payload', JSON.stringify(payload));
      url.searchParams.set('callback', callbackName);

      const script = document.createElement('script');
      const cleanup = () => {
        delete window[callbackName];
        if (script.parentNode) script.parentNode.removeChild(script);
      };

      const timeout = setTimeout(() => {
        cleanup();
        reject(new Error('Таймаут запроса (30 сек)'));
      }, 30000);

      window[callbackName] = (response) => {
        clearTimeout(timeout);
        cleanup();
        if (response && response.success) resolve(response.data);
        else reject(new Error((response && response.error) || 'Ошибка сервера'));
      };

      script.onerror = () => {
        clearTimeout(timeout);
        cleanup();
        reject(new Error('Ошибка сети при загрузке ответа'));
      };

      script.src = url.toString();
      document.body.appendChild(script);
    });
  }

  return Object.freeze({
    employees: Object.freeze({
      list: (includeInactive = false) => call('employees.list', { includeInactive }),
      add: (fullName) => call('employees.add', { fullName }),
      update: (id, fullName) => call('employees.update', { id, fullName }),
      remove: (id) => call('employees.delete', { id }),
    }),
    salary: Object.freeze({
      list: (filters = {}) => call('salary.list', filters),
      add: (data) => call('salary.add', data),
    }),
    dashboard: Object.freeze({
      get: (year, month) => call('dashboard.get', { year, month }),
    }),
  });
})();
