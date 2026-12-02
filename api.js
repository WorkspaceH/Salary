/**
 * Единственная точка взаимодействия с бэкендом.
 * UI зависит от этой абстракции, а не от fetch напрямую.
 */
const Api = (() => {
  async function call(action, payload = {}) {
    const body = new URLSearchParams();
    body.append('action', action);
    body.append('payload', JSON.stringify(payload));

    // ВАЖНО: Content-Type = application/x-www-form-urlencoded
    // НЕ вызывает preflight (OPTIONS) — обходит большинство CORS-проблем.
    const res = await fetch(window.APP_CONFIG.API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
      redirect: 'follow',
    });

    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    let json;
    try {
      json = await res.json();
    } catch {
      throw new Error('Сервер вернул некорректный ответ (не JSON)');
    }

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
