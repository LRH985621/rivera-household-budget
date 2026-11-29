/* Rivera Household Budget — router, views and charts.
   Plain ES module, no libraries, no network: every control reads and
   writes the local state from data.js and re-renders the current view. */

import {
  CATEGORIES,
  CURRENCY_SYMBOLS,
  availableMonths,
  categoryById,
  categorySpend,
  loadState,
  monthKey,
  monthLabel,
  monthTotals,
  resetState,
  saveState,
} from './data.js';

let state = loadState();
let currentMonth = availableMonths(state)[0];
let editingId = null;
let txnFilter = { category: 'all', type: 'all', search: '' };

const viewEl = document.getElementById('view');
const monthSelect = document.getElementById('month-select');
const brandName = document.getElementById('brand-name');

function esc(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function symbol() {
  return CURRENCY_SYMBOLS[state.household.currency] || '$';
}

function fmt(amount) {
  const sign = amount < 0 ? '-' : '';
  const value = Math.abs(amount).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${sign}${symbol()}${value}`;
}

function fmtWhole(amount) {
  return `${symbol()}${Math.round(Math.abs(amount)).toLocaleString('en-US')}`;
}

function route() {
  const hash = location.hash.replace(/^#\/?/, '');
  if (hash.startsWith('transactions')) return 'transactions';
  if (hash.startsWith('budgets')) return 'budgets';
  if (hash.startsWith('reports')) return 'reports';
  if (hash.startsWith('settings')) return 'settings';
  return 'dashboard';
}

function refreshMonthSelect() {
  const months = availableMonths(state);
  monthSelect.innerHTML = months
    .map((m) => `<option value="${m}" ${m === currentMonth ? 'selected' : ''}>${monthLabel(m)}</option>`)
    .join('');
}

function render() {
  brandName.textContent = state.household.name;
  document.title = `${state.household.name} — Family budget planner`;
  refreshMonthSelect();
  const r = route();
  document.querySelectorAll('.main-nav a').forEach((a) => {
    a.classList.toggle('active', a.dataset.route === r);
  });
  if (r === 'transactions') renderTransactions();
  else if (r === 'budgets') renderBudgets();
  else if (r === 'reports') renderReports();
  else if (r === 'settings') renderSettings();
  else renderDashboard();
}

/* ---------- shared pieces ---------- */

function statCard(kind, label, value, sub) {
  return `<div class="card stat-card ${kind}">
    <div class="label">${label}</div>
    <div class="value">${value}</div>
    <div class="sub">${sub}</div>
  </div>`;
}

function categoryBars(spend, total, limit) {
  const rows = CATEGORIES
    .map((c) => ({ cat: c, spent: spend[c.id] || 0 }))
    .filter((row) => row.spent > 0)
    .sort((a, b) => b.spent - a.spent)
    .slice(0, limit || 8);
  if (rows.length === 0) return '<p class="empty">No spending recorded this month yet.</p>';
  return rows
    .map((row) => {
      const pct = total > 0 ? Math.min(100, Math.round((row.spent / total) * 100)) : 0;
      return `<div class="cat-row">
        <div class="cat-top">
          <span class="cat-name">${row.cat.label}</span>
          <span class="cat-amount">${fmt(row.spent)} · ${pct}%</span>
        </div>
        <div class="bar-track"><div class="bar-fill" style="width:${pct}%;background:${row.cat.color}"></div></div>
      </div>`;
    })
    .join('');
}

function txnRow(t) {
  const cat = categoryById(t.category);
  const dot = t.category === 'income' ? '#17603f' : cat.color;
  const cls = t.amount > 0 ? 'in' : 'out';
  const sign = t.amount > 0 ? '+' : '−';
  const label = t.category === 'income' ? 'Income' : cat.label;
  return `<li>
    <span class="txn-dot" style="background:${dot}"></span>
    <div class="txn-main">
      <div class="txn-desc">${esc(t.description)}</div>
      <div class="txn-meta">${t.date} · ${label}</div>
    </div>
    <span class="txn-amount ${cls}">${sign}${fmtWhole(t.amount)}</span>
  </li>`;
}

/* ---------- charts (canvas, drawn locally) ---------- */

function setupCanvas(canvas, heightCss) {
  const dpr = window.devicePixelRatio || 1;
  const width = canvas.clientWidth;
  canvas.width = Math.max(1, Math.round(width * dpr));
  canvas.height = Math.round(heightCss * dpr);
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  return { ctx, width, height: heightCss };
}

function drawTrend(canvas, months) {
  const { ctx, width, height } = setupCanvas(canvas, 220);
  const pad = { top: 26, right: 12, bottom: 28, left: 46 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const maxVal = Math.max(1, ...months.flatMap((m) => [m.income, m.out]));
  const niceMax = Math.ceil(maxVal / 2000) * 2000;
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = '#5c6b62';
  ctx.strokeStyle = '#e3ddcd';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = pad.top + (plotH * i) / 4;
    const val = niceMax - (niceMax * i) / 4;
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(width - pad.right, y);
    ctx.stroke();
    ctx.textAlign = 'right';
    ctx.fillText(`$${Math.round(val).toLocaleString('en-US')}`, pad.left - 6, y + 4);
  }
  const groupW = plotW / months.length;
  const barW = Math.min(34, groupW / 3);
  months.forEach((m, i) => {
    const cx = pad.left + groupW * i + groupW / 2;
    const inH = (m.income / niceMax) * plotH;
    const outH = (m.out / niceMax) * plotH;
    ctx.fillStyle = '#17603f';
    ctx.fillRect(cx - barW - 3, pad.top + plotH - inH, barW, inH);
    ctx.fillStyle = '#d96a4f';
    ctx.fillRect(cx + 3, pad.top + plotH - outH, barW, outH);
    ctx.fillStyle = '#1e2a24';
    ctx.textAlign = 'center';
    ctx.fillText(m.short, cx, height - 8);
  });
  ctx.textAlign = 'left';
  ctx.fillStyle = '#17603f';
  ctx.fillText('■ Income', pad.left, 14);
  ctx.fillStyle = '#d96a4f';
  ctx.fillText('■ Spending + savings', pad.left + 80, 14);
}

function drawDonut(canvas, rows, total) {
  const { ctx, width, height } = setupCanvas(canvas, 240);
  const cx = 120;
  const cy = height / 2;
  const radius = 88;
  const inner = 52;
  let angle = -Math.PI / 2;
  rows.forEach((row) => {
    const sweep = (row.spent / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, angle, angle + sweep);
    ctx.closePath();
    ctx.fillStyle = row.cat.color;
    ctx.fill();
    angle += sweep;
  });
  ctx.beginPath();
  ctx.arc(cx, cy, inner, 0, Math.PI * 2);
  ctx.fillStyle = '#fffdf7';
  ctx.fill();
  ctx.fillStyle = '#1e2a24';
  ctx.textAlign = 'center';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText(fmtWhole(total), cx, cy - 2);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = '#5c6b62';
  ctx.fillText('spent + saved', cx, cy + 16);
  const legendX = 240;
  let ly = 26;
  ctx.textAlign = 'left';
  ctx.font = '13px system-ui, sans-serif';
  rows.forEach((row) => {
    ctx.fillStyle = row.cat.color;
    ctx.fillRect(legendX, ly - 10, 12, 12);
    ctx.fillStyle = '#1e2a24';
    const pct = Math.round((row.spent / total) * 100);
    ctx.fillText(`${row.cat.label} — ${fmtWhole(row.spent)} (${pct}%)`, legendX + 18, ly + 2);
    ly += 24;
  });
}

/* ---------- dashboard ---------- */

function renderDashboard() {
  const totals = monthTotals(state, currentMonth);
  const spend = categorySpend(state, currentMonth);
  const spentTotal = Object.values(spend).reduce((a, b) => a + b, 0);
  const rate = totals.income > 0 ? Math.round((totals.saved / totals.income) * 100) : 0;
  const months = availableMonths(state)
    .slice()
    .reverse()
    .map((m) => {
      const t = monthTotals(state, m);
      return {
        short: monthLabel(m).split(' ')[0].slice(0, 3),
        income: t.income,
        out: t.expenses + t.saved,
      };
    });
  const recent = state.transactions
    .filter((t) => monthKey(t.date) === currentMonth)
    .slice()
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, 6);
  const over = CATEGORIES.filter((c) => (spend[c.id] || 0) > (state.budgets[c.id] || 0));

  viewEl.innerHTML = `
    <div class="page-head">
      <h1>${monthLabel(currentMonth)} overview</h1>
      <p>How the ${esc(state.household.name)} is doing this month — income, spending, and what is left.</p>
    </div>
    ${over.length > 0 ? `<div class="notice warn">Heads up: ${over.map((c) => esc(c.label)).join(', ')} ${over.length === 1 ? 'is' : 'are'} over budget this month. See the <a href="#/budgets">Budgets</a> page to adjust.</div>` : ''}
    <div class="grid-4">
      ${statCard('income', 'Income', fmt(totals.income), `${state.transactions.filter((t) => monthKey(t.date) === currentMonth && t.amount > 0).length} paydays and payouts`)}
      ${statCard('', 'Spending', fmt(totals.expenses + totals.saved), `of which ${fmt(totals.saved)} moved to savings`)}
      ${statCard('balance', 'Left over', fmt(totals.balance), totals.balance >= 0 ? 'Unspent and unsaved — breathing room.' : 'Over the month’s income — time to trim.' )}
      ${statCard('good', 'Savings rate', `${rate}%`, `Goal: ${Math.round(((state.budgets.savings || 0) / Math.max(1, totals.income)) * 100)}% of income`)}
    </div>
    <div class="grid-2" style="margin-top:16px">
      <section class="card">
        <h2>Where the money went</h2>
        ${categoryBars(spend, spentTotal, 8)}
      </section>
      <section class="card">
        <h2>Recent transactions</h2>
        <ul class="txn-list">${recent.map(txnRow).join('')}</ul>
        <p style="margin:12px 0 0"><a href="#/transactions">See all transactions →</a></p>
      </section>
    </div>
    <section class="card" style="margin-top:16px">
      <h2>Income vs spending — last ${months.length} months</h2>
      <div class="chart-wrap"><canvas id="trend-chart" aria-label="Bar chart of monthly income versus spending"></canvas></div>
    </section>`;
  drawTrend(document.getElementById('trend-chart'), months);
}

/* ---------- transactions ---------- */

function renderTransactions() {
  const monthTxns = state.transactions
    .filter((t) => monthKey(t.date) === currentMonth)
    .slice()
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.id.localeCompare(a.id)));
  const filtered = monthTxns.filter((t) => {
    if (txnFilter.category !== 'all' && t.category !== txnFilter.category) return false;
    if (txnFilter.type === 'income' && t.amount <= 0) return false;
    if (txnFilter.type === 'expense' && t.amount >= 0) return false;
    if (txnFilter.search && !t.description.toLowerCase().includes(txnFilter.search.toLowerCase())) return false;
    return true;
  });
  const totals = monthTotals(state, currentMonth);
  const editing = editingId ? state.transactions.find((t) => t.id === editingId) : null;
  const defaultDate = currentMonth === '2026-11' ? '2026-11-29' : `${currentMonth}-01`;

  viewEl.innerHTML = `
    <div class="page-head">
      <h1>Transactions — ${monthLabel(currentMonth)}</h1>
      <p>${monthTxns.length} entries · ${fmt(totals.income)} in · ${fmt(totals.expenses + totals.saved)} out. Add, edit or remove anything below — every total updates at once.</p>
    </div>
    <section class="card" style="margin-bottom:16px">
      <h2>${editing ? 'Edit transaction' : 'Add a transaction'}</h2>
      <form id="txn-form">
        <div class="form-grid">
          <div class="field"><label for="f-date">Date</label><input id="f-date" type="date" required value="${editing ? editing.date : defaultDate}"></div>
          <div class="field"><label for="f-desc">Description</label><input id="f-desc" type="text" required maxlength="80" placeholder="e.g. Weekly groceries" value="${editing ? esc(editing.description) : ''}"></div>
          <div class="field"><label for="f-cat">Category</label>
            <select id="f-cat">${CATEGORIES.map((c) => `<option value="${c.id}" ${editing && editing.category === c.id ? 'selected' : ''}>${c.label}</option>`).join('')}<option value="income" ${editing && editing.category === 'income' ? 'selected' : ''}>Income</option></select>
          </div>
          <div class="field"><label for="f-amount">Amount (${symbol()})</label><input id="f-amount" type="number" min="0.01" step="0.01" required placeholder="0.00" value="${editing ? Math.abs(editing.amount).toFixed(2) : ''}"></div>
        </div>
        <div style="display:flex;gap:10px;align-items:center;margin-top:12px;flex-wrap:wrap">
          <div class="type-toggle" role="group" aria-label="Transaction type">
            <button type="button" id="type-expense" class="${!editing || editing.amount < 0 ? 'on-expense' : ''}">Spending</button>
            <button type="button" id="type-income" class="${editing && editing.amount > 0 ? 'on-income' : ''}">Income</button>
          </div>
          <button class="btn" type="submit">${editing ? 'Save changes' : 'Add transaction'}</button>
          ${editing ? '<button class="btn secondary" type="button" id="cancel-edit">Cancel</button>' : ''}
        </div>
        <p class="hint">Pick “Income” for paydays and payouts, “Spending” for everything going out. A savings transfer uses the Savings category.</p>
      </form>
    </section>
    <section class="card">
      <h2>All transactions</h2>
      <div class="toolbar">
        <div class="field"><label for="filter-cat">Category</label>
          <select id="filter-cat"><option value="all">All categories</option>${CATEGORIES.map((c) => `<option value="${c.id}" ${txnFilter.category === c.id ? 'selected' : ''}>${c.label}</option>`).join('')}<option value="income" ${txnFilter.category === 'income' ? 'selected' : ''}>Income</option></select>
        </div>
        <div class="field"><label for="filter-type">Type</label>
          <select id="filter-type"><option value="all" ${txnFilter.type === 'all' ? 'selected' : ''}>All</option><option value="expense" ${txnFilter.type === 'expense' ? 'selected' : ''}>Spending</option><option value="income" ${txnFilter.type === 'income' ? 'selected' : ''}>Income</option></select>
        </div>
        <div class="field"><label for="filter-search">Search</label><input id="filter-search" type="search" placeholder="Search descriptions…" value="${esc(txnFilter.search)}"></div>
      </div>
      ${filtered.length === 0 ? '<p class="empty">Nothing matches these filters. Try clearing the search or picking another category.</p>' : `
      <ul class="txn-list">
        ${filtered.map((t) => `<li>
          <span class="txn-dot" style="background:${t.category === 'income' ? '#17603f' : categoryById(t.category).color}"></span>
          <div class="txn-main">
            <div class="txn-desc">${esc(t.description)}</div>
            <div class="txn-meta">${t.date} · ${t.category === 'income' ? 'Income' : categoryById(t.category).label}</div>
          </div>
          <span class="txn-amount ${t.amount > 0 ? 'in' : 'out'}">${t.amount > 0 ? '+' : '−'}${fmtWhole(t.amount)}</span>
          <button class="btn secondary small" data-edit="${t.id}">Edit</button>
          <button class="btn danger small" data-delete="${t.id}">Delete</button>
        </li>`).join('')}
      </ul>`}
    </section>`;

  let formType = editing ? (editing.amount > 0 ? 'income' : 'expense') : 'expense';
  const typeExpenseBtn = document.getElementById('type-expense');
  const typeIncomeBtn = document.getElementById('type-income');
  const setType = (kind) => {
    formType = kind;
    typeExpenseBtn.className = kind === 'expense' ? 'on-expense' : '';
    typeIncomeBtn.className = kind === 'income' ? 'on-income' : '';
  };
  typeExpenseBtn.addEventListener('click', () => setType('expense'));
  typeIncomeBtn.addEventListener('click', () => setType('income'));

  document.getElementById('txn-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const date = document.getElementById('f-date').value;
    const description = document.getElementById('f-desc').value.trim();
    const category = document.getElementById('f-cat').value;
    const rawAmount = parseFloat(document.getElementById('f-amount').value);
    if (!date || !description || !Number.isFinite(rawAmount) || rawAmount <= 0) return;
    const amount = formType === 'income' ? Math.abs(rawAmount) : -Math.abs(rawAmount);
    const cat = formType === 'income' ? 'income' : category === 'income' ? 'other' : category;
    if (editing) {
      editing.date = date;
      editing.description = description;
      editing.category = cat;
      editing.amount = amount;
      editingId = null;
    } else {
      state.transactions.push({
        id: `user-${Date.now()}`,
        date,
        description,
        category: cat,
        amount,
      });
    }
    saveState(state);
    if (monthKey(date) !== currentMonth) currentMonth = monthKey(date);
    render();
  });

  const cancelBtn = document.getElementById('cancel-edit');
  if (cancelBtn) cancelBtn.addEventListener('click', () => { editingId = null; render(); });

  document.getElementById('filter-cat').addEventListener('change', (e) => { txnFilter.category = e.target.value; render(); });
  document.getElementById('filter-type').addEventListener('change', (e) => { txnFilter.type = e.target.value; render(); });
  document.getElementById('filter-search').addEventListener('input', (e) => {
    txnFilter.search = e.target.value;
    const list = document.querySelector('.txn-list');
    if (list) render();
  });

  viewEl.querySelectorAll('[data-edit]').forEach((btn) => {
    btn.addEventListener('click', () => { editingId = btn.dataset.edit; render(); window.scrollTo(0, 0); });
  });
  viewEl.querySelectorAll('[data-delete]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = state.transactions.find((t) => t.id === btn.dataset.delete);
      if (target && confirm(`Delete “${target.description}” (${fmt(target.amount)})?`)) {
        state.transactions = state.transactions.filter((t) => t.id !== target.id);
        saveState(state);
        render();
      }
    });
  });
}

/* ---------- budgets ---------- */

function renderBudgets() {
  const spend = categorySpend(state, currentMonth);
  const totalBudget = CATEGORIES.reduce((sum, c) => sum + (state.budgets[c.id] || 0), 0);
  const totalSpent = CATEGORIES.reduce((sum, c) => sum + (spend[c.id] || 0), 0);
  const overCount = CATEGORIES.filter((c) => (spend[c.id] || 0) > (state.budgets[c.id] || 0)).length;

  viewEl.innerHTML = `
    <div class="page-head">
      <h1>Budgets — ${monthLabel(currentMonth)}</h1>
      <p>Monthly limits per category. Change a limit and save — the dashboard and reports pick it up right away.</p>
    </div>
    <div class="card" style="margin-bottom:16px">
      <div class="budget-summary">
        <span>Total planned: <b>${fmt(totalBudget)}</b></span>
        <span>Spent + saved so far: <b>${fmt(totalSpent)}</b></span>
        <span>Categories over budget: <b>${overCount}</b></span>
      </div>
    </div>
    <div class="budget-grid">
      ${CATEGORIES.map((c) => {
        const spent = spend[c.id] || 0;
        const limit = state.budgets[c.id] || 0;
        const pct = limit > 0 ? Math.round((spent / limit) * 100) : 0;
        const over = spent > limit;
        const remaining = limit - spent;
        return `<section class="card budget-card">
          <div class="budget-top"><h3>${c.label}</h3><span class="spent ${over ? 'over' : ''}">${fmt(spent)} / ${fmt(limit)}</span></div>
          <div class="bar-track" style="margin-top:10px"><div class="bar-fill" style="width:${Math.min(100, pct)}%;background:${over ? '#b3382c' : c.color}"></div></div>
          <p class="budget-note ${over ? 'over' : 'left'}">${over ? `${fmt(-remaining)} over budget — ${pct}% used.` : `${fmt(remaining)} left — ${pct}% used.`}</p>
          <div class="budget-edit">
            <label for="limit-${c.id}">Monthly limit</label>
            <input id="limit-${c.id}" type="number" min="0" step="10" value="${limit}">
            <button class="btn small" data-save-limit="${c.id}">Save</button>
          </div>
        </section>`;
      }).join('')}
    </div>`;

  viewEl.querySelectorAll('[data-save-limit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const input = document.getElementById(`limit-${btn.dataset.saveLimit}`);
      const value = parseFloat(input.value);
      if (Number.isFinite(value) && value >= 0) {
        state.budgets[btn.dataset.saveLimit] = Math.round(value);
        saveState(state);
        render();
      }
    });
  });
}

/* ---------- reports ---------- */

function renderReports() {
  const spend = categorySpend(state, currentMonth);
  const totals = monthTotals(state, currentMonth);
  const spentTotal = Object.values(spend).reduce((a, b) => a + b, 0);
  const rows = CATEGORIES
    .map((c) => ({ cat: c, spent: spend[c.id] || 0 }))
    .filter((row) => row.spent > 0)
    .sort((a, b) => b.spent - a.spent);
  const months = availableMonths(state)
    .slice()
    .reverse()
    .map((m) => {
      const t = monthTotals(state, m);
      return { short: monthLabel(m).split(' ')[0].slice(0, 3), income: t.income, out: t.expenses + t.saved };
    });
  const biggest = state.transactions
    .filter((t) => monthKey(t.date) === currentMonth && t.amount < 0 && t.category !== 'savings')
    .sort((a, b) => a.amount - b.amount)[0];
  const daysInMonth = new Date(Number(currentMonth.slice(0, 4)), Number(currentMonth.slice(5, 7)), 0).getDate();
  const daily = totals.expenses / daysInMonth;
  const prevKey = availableMonths(state).find((m) => m < currentMonth);
  const prevTotals = prevKey ? monthTotals(state, prevKey) : null;
  const prevOut = prevTotals ? prevTotals.expenses + prevTotals.saved : null;
  const delta = prevOut !== null && prevOut > 0 ? Math.round((((totals.expenses + totals.saved) - prevOut) / prevOut) * 100) : null;

  viewEl.innerHTML = `
    <div class="page-head">
      <h1>Reports — ${monthLabel(currentMonth)}</h1>
      <p>The month in pictures: where the money went, how it compares with the months before, and what stands out.</p>
    </div>
    <div class="grid-2">
      <section class="card">
        <h2>Spending by category</h2>
        <div class="chart-wrap"><canvas id="donut-chart" aria-label="Donut chart of spending by category"></canvas></div>
      </section>
      <section class="card">
        <h2>What stands out</h2>
        <ul class="insight-list">
          <li>Biggest category: <b>${rows.length ? rows[0].cat.label : '—'}</b> at <b>${rows.length ? fmt(rows[0].spent) : '—'}</b> (${rows.length ? Math.round((rows[0].spent / spentTotal) * 100) : 0}% of the month).</li>
          <li>Biggest single expense: <b>${biggest ? esc(biggest.description) : '—'}</b> — <b>${biggest ? fmt(biggest.amount) : '—'}</b> on ${biggest ? biggest.date : ''}.</li>
          <li>Average daily spending: <b>${fmt(daily)}</b> across ${daysInMonth} days.</li>
          <li>Savings rate: <b>${totals.income > 0 ? Math.round((totals.saved / totals.income) * 100) : 0}%</b> of income moved to savings (${fmt(totals.saved)}).</li>
          ${delta === null ? '<li>No earlier month to compare with yet.</li>' : `<li>Compared with ${monthLabel(prevKey)}: spending ${delta <= 0 ? 'down' : 'up'} <b>${Math.abs(delta)}%</b>.</li>`}
          <li>Money left over: <b>${fmt(totals.balance)}</b> after spending and saving.</li>
        </ul>
      </section>
    </div>
    <section class="card" style="margin-top:16px">
      <h2>Income vs spending — last ${months.length} months</h2>
      <div class="chart-wrap"><canvas id="trend-chart" aria-label="Bar chart of monthly income versus spending"></canvas></div>
      <div class="legend"><span><span class="swatch" style="background:#17603f"></span>Income</span><span><span class="swatch" style="background:#d96a4f"></span>Spending + savings</span></div>
    </section>`;
  drawDonut(document.getElementById('donut-chart'), rows, spentTotal);
  drawTrend(document.getElementById('trend-chart'), months);
}

/* ---------- settings ---------- */

function renderSettings() {
  viewEl.innerHTML = `
    <div class="page-head">
      <h1>Household settings</h1>
      <p>Who lives here, what the money is called, and a fresh start when you need one.</p>
    </div>
    <div class="stack">
      <section class="card">
        <h2>Household</h2>
        <div class="form-grid" style="grid-template-columns: 2fr 1fr">
          <div class="field"><label for="house-name">Household name</label><input id="house-name" type="text" maxlength="40" value="${esc(state.household.name)}"></div>
          <div class="field"><label for="currency">Currency</label>
            <select id="currency">
              <option value="USD" ${state.household.currency === 'USD' ? 'selected' : ''}>USD — US dollar ($)</option>
              <option value="EUR" ${state.household.currency === 'EUR' ? 'selected' : ''}>EUR — Euro (€)</option>
              <option value="GBP" ${state.household.currency === 'GBP' ? 'selected' : ''}>GBP — Pound sterling (£)</option>
            </select>
          </div>
        </div>
        <p style="margin:12px 0 0"><button class="btn" id="save-household">Save household</button></p>
      </section>
      <section class="card">
        <h2>Members</h2>
        ${state.household.members.map((m, i) => `<div class="member-row">
          <div><div class="member-name">${esc(m.name)}</div><div class="member-role">${esc(m.role)}</div></div>
          <button class="btn danger small" data-remove-member="${i}">Remove</button>
        </div>`).join('')}
        <form id="member-form" style="margin-top:14px">
          <div class="form-grid" style="grid-template-columns: 1fr 1fr auto">
            <div class="field"><label for="member-name">Name</label><input id="member-name" type="text" required maxlength="40" placeholder="e.g. Alex Rivera"></div>
            <div class="field"><label for="member-role">Role</label><input id="member-role" type="text" maxlength="40" placeholder="e.g. Age 12"></div>
            <button class="btn" type="submit">Add member</button>
          </div>
        </form>
      </section>
      <section class="card">
        <h2>Your data</h2>
        <p style="margin:0 0 12px">Everything on this site — ${state.transactions.length} transactions, ${state.household.members.length} members, ${CATEGORIES.length} budget limits — is stored only in this browser.</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap">
          <button class="btn secondary" id="export-data">Download my data (JSON)</button>
          <button class="btn danger" id="reset-data">Reset to the demo household</button>
        </div>
        <p class="hint">Resetting replaces all of your edits with the original Rivera demo figures.</p>
      </section>
    </div>`;

  document.getElementById('save-household').addEventListener('click', () => {
    const name = document.getElementById('house-name').value.trim();
    const currency = document.getElementById('currency').value;
    if (name) state.household.name = name;
    state.household.currency = currency;
    saveState(state);
    render();
  });

  document.getElementById('member-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const name = document.getElementById('member-name').value.trim();
    const role = document.getElementById('member-role').value.trim() || 'Member';
    if (!name) return;
    state.household.members.push({ name, role });
    saveState(state);
    render();
  });

  viewEl.querySelectorAll('[data-remove-member]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const index = Number(btn.dataset.removeMember);
      if (confirm(`Remove ${state.household.members[index].name} from the household?`)) {
        state.household.members.splice(index, 1);
        saveState(state);
        render();
      }
    });
  });

  document.getElementById('export-data').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'rivera-household-budget.json';
    link.click();
    URL.revokeObjectURL(url);
  });

  document.getElementById('reset-data').addEventListener('click', () => {
    if (confirm('Reset everything to the original demo household? Your edits will be lost.')) {
      state = resetState();
      currentMonth = availableMonths(state)[0];
      editingId = null;
      render();
    }
  });
}

/* ---------- boot ---------- */

monthSelect.addEventListener('change', () => {
  currentMonth = monthSelect.value;
  render();
});

window.addEventListener('hashchange', () => {
  editingId = null;
  render();
});

render();
