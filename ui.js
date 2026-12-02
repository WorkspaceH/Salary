const Ui = (() => {
  const toastEl = () => document.getElementById('toast');

  function toast(message, type = 'info') {
    const el = toastEl();
    el.textContent = message;
    el.className = `toast ${type} show`;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove('show'), 3000);
  }

  function money(n) {
    return new Intl.NumberFormat('ru-RU', {
      minimumFractionDigits: 2, maximumFractionDigits: 2,
    }).format(Number(n) || 0);
  }

  function dateRu(iso) {
    if (!iso) return '';
    const [y, m, d] = iso.split('-');
    return `${d}.${m}.${y}`;
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = String(str ?? '');
    return div.innerHTML;
  }

  return Object.freeze({ toast, money, dateRu, escapeHtml });
})();
