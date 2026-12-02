const App = (() => {
  const state = {
    employees: [],
    salary: [],
    filters: { from: '', to: '' },
    dashboardPeriod: new Date(),
  };

  // ---------- Навигация ----------
  function initTabs() {
    document.querySelectorAll('.tab').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });
  }

  function switchTab(name) {
    document.querySelectorAll('.tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === name));
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === name));
    if (name === 'dashboard') loadDashboard();
    if (name === 'employees') loadEmployees();
    if (name === 'salary') loadSalary();
  }

  // ---------- Сотрудники ----------
  async function loadEmployees() {
    const tbody = document.querySelector('#employees-table tbody');
    Ui.renderSkeleton(tbody, 2, 3);
    try {
      state.employees = await Api.employees.list();
      renderEmployees();
      populateEmployeeSelect();
    } catch (e) { Ui.toast(e.message, 'error'); }
  }

  function renderEmployees() {
    const table = document.getElementById('employees-table');
    const tbody = table.querySelector('tbody');
    tbody.innerHTML = state.employees.length
      ? state.employees.map((e) => `
        <tr>
          <td>${Ui.escapeHtml(e.fullName)}</td>
          <td class="actions">
            <button class="btn-link" data-action="edit" data-id="${e.id}">✏️</button>
            <button class="btn-link danger" data-action="remove" data-id="${e.id}">🗑️</button>
          </td>
        </tr>`).join('')
      : '<tr><td colspan="2" class="empty">Нет сотрудников</td></tr>';
    Ui.flashTable(table);
  }

  async function handleEmployeeSubmit(ev) {
    ev.preventDefault();
    const form = ev.target;
    const id = form.elements.id.value;
    const fullName = form.elements.fullName.value;
    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn.disabled = true;

    try {
      await Ui.withBusy(async () => {
        if (id) await Api.employees.update(id, fullName);
        else await Api.employees.add(fullName);
      });
      form.closest('dialog').close();
      Ui.toast('Сохранено', 'success');
      await loadEmployees();
    } catch (e) {
      Ui.toast(e.message, 'error');
    } finally {
      submitBtn.disabled = false;
    }
  }

  async function handleEmployeeDelete(id) {
    if (!confirm('Удалить сотрудника? Записи ЗП сохранятся.')) return;
    try {
      await Ui.withBusy(() => Api.employees.remove(id));
      Ui.toast('Удалён', 'success');
      await loadEmployees();
    } catch (e) { Ui.toast(e.message, 'error'); }
  }

  function openEmployeeModal(employee = null) {
    const dlg = document.getElementById('employee-modal');
    const form = dlg.querySelector('form');
    form.reset();
    form.elements.id.value = employee?.id || '';
    form.elements.fullName.value = employee?.fullName || '';
    dlg.querySelector('h2').textContent = employee ? 'Редактировать' : 'Добавить сотрудника';
    dlg.showModal();
  }

  // ---------- ЗП ----------
  async function loadSalary() {
    const tbody = document.querySelector('#salary-table tbody');
    Ui.renderSkeleton(tbody, 4, 4);
    try {
      state.salary = await Api.salary.list(state.filters);
      renderSalary();
    } catch (e) { Ui.toast(e.message, 'error'); }
  }

  function renderSalary() {
    const table = document.getElementById('salary-table');
    const tbody = table.querySelector('tbody');
    tbody.innerHTML = state.salary.length
      ? state.salary.map((r) => `
        <tr>
          <td>${Ui.dateRu(r.date)}</td>
          <td>${Ui.escapeHtml(r.employeeName)}</td>
          <td class="num">${Ui.money(r.to)}</td>
          <td class="num">${Ui.money(r.mfOl)}</td>
        </tr>`).join('')
      : '<tr><td colspan="4" class="empty">Нет записей</td></tr>';
    Ui.flashTable(table);
  }

  function populateEmployeeSelect() {
    const select = document.querySelector('#salary-form select[name="employeeId"]');
    select.innerHTML = state.employees
      .map((e) => `<option value="${e.id}">${Ui.escapeHtml(e.fullName)}</option>`)
      .join('');
  }

  async function handleSalarySubmit(ev) {
    ev.preventDefault();
    const f = ev.target;
    const submitBtn = f.querySelector('button[type="submit"]');
    submitBtn.disabled = true;

    try {
      await Ui.withBusy(() =>
        Api.salary.add({
          employeeId: f.elements.employeeId.value,
          date: f.elements.date.value,
          to: Number(f.elements.to.value) || 0,
          mfOl: Number(f.elements.mfOl.value) || 0,
        })
      );
      f.closest('dialog').close();
      Ui.toast('Запись добавлена', 'success');
      await loadSalary();
    } catch (e) {
      Ui.toast(e.message, 'error');
    } finally {
      submitBtn.disabled = false;
    }
  }

  // ---------- Дашборд ----------
  const MONTHS_RU = ['Январь','Февраль','Март','Апрель','Май','Июнь',
                     'Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];

  async function loadDashboard() {
    const d = state.dashboardPeriod;
    const badge = document.getElementById('dashboard-period-badge');
    const tbody = document.querySelector('#dashboard-table tbody');

    // Индикация: месяц в бейдже сразу меняется + "загрузка"
    badge.textContent = `${MONTHS_RU[d.getMonth()]} ${d.getFullYear()} · загрузка…`;
    badge.classList.add('loading');
    Ui.renderSkeleton(tbody, 3, 5);

    try {
      const data = await Api.dashboard.get(d.getFullYear(), d.getMonth() + 1);
      renderDashboard(data);
      badge.textContent = `${MONTHS_RU[d.getMonth()]} ${d.getFullYear()}`;
    } catch (e) {
      Ui.toast(e.message, 'error');
      badge.textContent = `${MONTHS_RU[d.getMonth()]} ${d.getFullYear()} · ошибка`;
    } finally {
      badge.classList.remove('loading');
    }
  }

  function renderDashboard(data) {
    const table = document.getElementById('dashboard-table');
    const tbody = table.querySelector('tbody');
    tbody.innerHTML = data.rows.length
      ? data.rows.map((r) => `
        <tr>
          <td>${Ui.escapeHtml(r.fullName)}</td>
          <td class="num">${Ui.money(r.to)}</td>
          <td class="num">${Ui.money(r.mfOl)}</td>
        </tr>`).join('')
      : '<tr><td colspan="3" class="empty">Нет данных</td></tr>';
    Ui.flashTable(table);
  }

  // ---------- Инициализация ----------
  async function init() {
    initTabs();

    document.getElementById('add-employee-btn')
      .addEventListener('click', () => openEmployeeModal());
    document.getElementById('employee-form')
      .addEventListener('submit', handleEmployeeSubmit);

    document.querySelector('#employees-table').addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-action]');
      if (!btn) return;
      const id = btn.dataset.id;
      if (btn.dataset.action === 'edit') {
        openEmployeeModal(state.employees.find((x) => x.id === id));
      } else if (btn.dataset.action === 'remove') {
        handleEmployeeDelete(id);
      }
    });

    document.getElementById('add-salary-btn').addEventListener('click', () => {
      const form = document.getElementById('salary-form');
      form.reset();
      form.elements.date.value = new Date().toISOString().slice(0, 10);
      document.getElementById('salary-modal').showModal();
    });
    document.getElementById('salary-form').addEventListener('submit', handleSalarySubmit);

    document.getElementById('apply-filter-btn').addEventListener('click', () => {
      state.filters.from = document.getElementById('filter-from').value;
      state.filters.to = document.getElementById('filter-to').value;
      loadSalary();
    });
    document.getElementById('reset-filter-btn').addEventListener('click', () => {
      document.getElementById('filter-from').value = '';
      document.getElementById('filter-to').value = '';
      state.filters = { from: '', to: '' };
      loadSalary();
    });

    document.querySelectorAll('dialog [data-close]').forEach((b) => {
      b.addEventListener('click', () => b.closest('dialog').close());
    });

    const monthInput = document.getElementById('dashboard-month');
    const now = new Date();
    monthInput.value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    monthInput.addEventListener('change', () => {
      const [y, m] = monthInput.value.split('-').map(Number);
      state.dashboardPeriod = new Date(y, m - 1, 1);
      loadDashboard();
    });

    await loadEmployees();
    await loadSalary();
  }

  return Object.freeze({ init });
})();

document.addEventListener('DOMContentLoaded', () => App.init());
