const Ui = (() => {
  function toast(message, type = 'info') {
    const el = document.getElementById('toast');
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

  /**
   * Блокирует весь интерфейс на время операции.
   * Использование: await Ui.withBusy(() => Api.employees.add(...));
   */
  async function withBusy(fn) {
    let overlay = document.getElementById('busy-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'busy-overlay';
      overlay.className = 'busy-overlay';
      overlay.innerHTML = '<div class="busy-spinner"></div>';
      document.body.appendChild(overlay);
    }
    // Принудительный reflow, чтобы transition сработал
    void overlay.offsetWidth;
    overlay.classList.add('show');
    try {
      return await fn();
    } finally {
      overlay.classList.remove('show');
    }
  }

  function renderSkeleton(tbody, cols, rows = 3) {
    tbody.innerHTML = Array.from({ length: rows }).map(() => `
      <tr class="skeleton-row">
        ${Array.from({ length: cols }).map(() => '<td></td>').join('')}
      </tr>
    `).join('');
  }

  /** Добавляет класс анимации к таблице на 0.35 сек */
  function flashTable(table) {
    table.classList.remove('table-fade');
    void table.offsetWidth;
    table.classList.add('table-fade');
  }

  return Object.freeze({ toast, money, dateRu, escapeHtml, withBusy, renderSkeleton, flashTable });
})();
