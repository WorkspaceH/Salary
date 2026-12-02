/**
 * Единственная точка взаимодействия с бэкендом.
 * UI зависит от этой абстракции, а не от fetch напрямую.
 */
const Api = (() => {
  async function call(action, payload = {}) {
    const body = new URLSearchParams();
    body.append('action', action);
    body.append('payload', JSON.stringify(payload));

    const res = await fetch(window.APP_CONFIG.API_URL, { method: 'POST', body });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Неизвестная ошибка');
    return json.data;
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
