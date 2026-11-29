/* Demo data and local storage for the Rivera household budget site.
   All figures are invented for this demo household. Amounts are in the
   household currency; a negative amount is money going out, a positive
   amount is money coming in. Everything is stored in localStorage, so
   nothing ever leaves the browser. */

export const CATEGORIES = [
  { id: 'housing', label: 'Housing', color: '#2e6b4f' },
  { id: 'groceries', label: 'Groceries', color: '#e8a33d' },
  { id: 'utilities', label: 'Utilities', color: '#5b8db2' },
  { id: 'transport', label: 'Transport', color: '#7a5fb0' },
  { id: 'dining', label: 'Dining Out', color: '#d96a4f' },
  { id: 'entertainment', label: 'Entertainment', color: '#b06a9b' },
  { id: 'health', label: 'Health', color: '#3f9d8a' },
  { id: 'clothing', label: 'Clothing', color: '#8a7d6b' },
  { id: 'kids', label: 'Kids', color: '#a3b86b' },
  { id: 'savings', label: 'Savings', color: '#1f6f8b' },
  { id: 'other', label: 'Other', color: '#9aa0a6' },
];

export const CURRENCY_SYMBOLS = { USD: '$', EUR: '€', GBP: '£' };

export const DEFAULT_BUDGETS = {
  housing: 1850,
  groceries: 950,
  utilities: 320,
  transport: 480,
  dining: 300,
  entertainment: 200,
  health: 250,
  clothing: 200,
  kids: 300,
  savings: 1800,
  other: 150,
};

/* Seed rows: [date, description, category, amount] */
const SEED_ROWS = [
  ['2026-08-01', "Maya's salary — Northwind Studio", 'income', 4800],
  ['2026-08-01', 'Monthly rent', 'housing', -1850],
  ['2026-08-03', 'Whole Foods Market', 'groceries', -149.6],
  ['2026-08-05', 'City electric bill', 'utilities', -158.9],
  ['2026-08-07', 'Shell fuel', 'transport', -55.4],
  ['2026-08-09', 'Summer camp fee — Noah', 'kids', -210],
  ['2026-08-11', 'Family BBQ dinner', 'dining', -82.3],
  ['2026-08-13', 'Costco weekly shop', 'groceries', -191.75],
  ['2026-08-15', "Jordan's salary — City Library", 'income', 4200],
  ['2026-08-16', 'Car payment — Honda CR-V', 'transport', -380],
  ['2026-08-18', 'Internet — Fiber 500', 'utilities', -79],
  ['2026-08-20', 'Safeway groceries', 'groceries', -128.9],
  ['2026-08-21', 'Freelance logo design', 'income', 300],
  ['2026-08-23', 'Water bill', 'utilities', -63.4],
  ['2026-08-25', 'Movie night — Regal Cinema', 'entertainment', -38],
  ['2026-08-27', 'Whole Foods Market', 'groceries', -144.2],
  ['2026-08-29', 'Chevron fuel', 'transport', -49.6],
  ['2026-08-31', 'Transfer to savings', 'savings', -1800],
  ['2026-09-01', "Maya's salary — Northwind Studio", 'income', 4800],
  ['2026-09-01', 'Monthly rent', 'housing', -1850],
  ['2026-09-02', 'Back-to-school supplies', 'kids', -124.5],
  ['2026-09-04', 'Whole Foods Market', 'groceries', -155.3],
  ['2026-09-06', 'City electric bill', 'utilities', -141.8],
  ['2026-09-08', 'Shell fuel', 'transport', -61.75],
  ['2026-09-10', 'Ramen dinner — Menya', 'dining', -58.4],
  ['2026-09-12', 'Costco weekly shop', 'groceries', -176.2],
  ['2026-09-14', 'Internet — Fiber 500', 'utilities', -79],
  ['2026-09-15', "Jordan's salary — City Library", 'income', 4200],
  ['2026-09-16', 'Car payment — Honda CR-V', 'transport', -380],
  ['2026-09-17', "New shoes — Noah", 'clothing', -68],
  ['2026-09-19', 'Trader Joe’s', 'groceries', -142.85],
  ['2026-09-20', 'Freelance illustration', 'income', 410],
  ['2026-09-22', 'Water bill', 'utilities', -57.9],
  ['2026-09-24', 'Gym membership', 'health', -45],
  ['2026-09-26', 'Pizza night', 'dining', -39.8],
  ['2026-09-28', 'Whole Foods Market', 'groceries', -138.45],
  ['2026-09-29', 'Chevron fuel', 'transport', -47.3],
  ['2026-09-30', 'Transfer to savings', 'savings', -1800],
  ['2026-10-01', "Maya's salary — Northwind Studio", 'income', 4800],
  ['2026-10-01', 'Monthly rent', 'housing', -1850],
  ['2026-10-03', 'Whole Foods Market', 'groceries', -168.4],
  ['2026-10-05', 'City electric bill', 'utilities', -132.55],
  ['2026-10-06', 'Shell fuel', 'transport', -58.2],
  ['2026-10-08', 'Trader Joe’s', 'groceries', -112.75],
  ['2026-10-10', 'Halloween costumes — Emma & Noah', 'kids', -92.4],
  ['2026-10-11', 'Thai dinner — Thai Palace', 'dining', -71.2],
  ['2026-10-12', 'Internet — Fiber 500', 'utilities', -79],
  ['2026-10-14', 'Costco weekly shop', 'groceries', -203.15],
  ['2026-10-15', "Jordan's salary — City Library", 'income', 4200],
  ['2026-10-16', 'Car payment — Honda CR-V', 'transport', -380],
  ['2026-10-18', 'Concert tickets — City Hall', 'entertainment', -120],
  ['2026-10-20', 'Safeway groceries', 'groceries', -134.6],
  ['2026-10-21', 'Freelance illustration', 'income', 280],
  ['2026-10-22', 'Water bill', 'utilities', -61.3],
  ['2026-10-24', 'CVS pharmacy', 'health', -38.75],
  ['2026-10-26', 'Burger joint — Five Guys', 'dining', -54.6],
  ['2026-10-27', 'Chevron fuel', 'transport', -44.1],
  ['2026-10-28', 'Whole Foods Market', 'groceries', -149.9],
  ['2026-10-30', 'Transfer to savings', 'savings', -1800],
  ['2026-11-01', "Maya's salary — Northwind Studio", 'income', 4800],
  ['2026-11-01', 'Monthly rent', 'housing', -1850],
  ['2026-11-02', 'Whole Foods Market', 'groceries', -142.6],
  ['2026-11-03', 'City electric bill', 'utilities', -148.2],
  ['2026-11-04', 'Shell fuel', 'transport', -52.4],
  ['2026-11-05', 'School lunch fees — Emma & Noah', 'kids', -86],
  ['2026-11-06', 'Trader Joe’s', 'groceries', -98.35],
  ['2026-11-07', 'Movie night — Regal Cinema', 'entertainment', -46],
  ['2026-11-08', 'Internet — Fiber 500', 'utilities', -79],
  ['2026-11-09', 'Olive Garden dinner', 'dining', -64.8],
  ['2026-11-10', 'CVS pharmacy', 'health', -42.1],
  ['2026-11-12', 'Costco weekly shop', 'groceries', -187.45],
  ['2026-11-13', 'Car payment — Honda CR-V', 'transport', -380],
  ['2026-11-14', 'Water bill', 'utilities', -58.75],
  ['2026-11-15', "Jordan's salary — City Library", 'income', 4200],
  ['2026-11-16', 'Kids’ winter jackets', 'clothing', -74.99],
  ['2026-11-17', 'Sushi dinner — Kiku', 'dining', -88.5],
  ['2026-11-18', 'Gym membership', 'health', -45],
  ['2026-11-19', 'Safeway groceries', 'groceries', -121.2],
  ['2026-11-20', 'Freelance logo design', 'income', 350],
  ['2026-11-21', 'Streaming — Netflix & Spotify', 'entertainment', -32.97],
  ['2026-11-22', 'Chevron fuel', 'transport', -48.9],
  ['2026-11-23', 'Dentist copay — Emma', 'health', -75],
  ['2026-11-24', 'Whole Foods Market', 'groceries', -156.8],
  ['2026-11-25', 'Pizza night', 'dining', -42.3],
  ['2026-11-26', 'Transfer to savings', 'savings', -1800],
];

const STORAGE_KEY = 'rivera-household-budget-v1';

function seedState() {
  return {
    household: {
      name: 'Rivera Household',
      members: [
        { name: 'Maya Rivera', role: 'Parent — designer' },
        { name: 'Jordan Rivera', role: 'Parent — librarian' },
        { name: 'Emma Rivera', role: 'Age 9' },
        { name: 'Noah Rivera', role: 'Age 6' },
      ],
      currency: 'USD',
    },
    budgets: { ...DEFAULT_BUDGETS },
    transactions: SEED_ROWS.map((row, i) => ({
      id: `seed-${i + 1}`,
      date: row[0],
      description: row[1],
      category: row[2],
      amount: row[3],
    })),
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.transactions) && parsed.household) return parsed;
    }
  } catch (e) {
    /* corrupted storage falls through to a fresh seed */
  }
  const fresh = seedState();
  saveState(fresh);
  return fresh;
}

export function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function resetState() {
  const fresh = seedState();
  saveState(fresh);
  return fresh;
}

export function monthKey(dateStr) {
  return dateStr.slice(0, 7);
}

export function monthLabel(key) {
  const [year, month] = key.split('-').map(Number);
  const names = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  return `${names[month - 1]} ${year}`;
}

export function availableMonths(state) {
  const keys = new Set(state.transactions.map((t) => monthKey(t.date)));
  return [...keys].sort().reverse();
}

export function monthTotals(state, key) {
  let income = 0;
  let expenses = 0;
  let saved = 0;
  for (const t of state.transactions) {
    if (monthKey(t.date) !== key) continue;
    if (t.amount > 0) income += t.amount;
    else if (t.category === 'savings') saved += -t.amount;
    else expenses += -t.amount;
  }
  return { income, expenses, saved, balance: income - expenses - saved };
}

export function categorySpend(state, key) {
  const spend = {};
  for (const c of CATEGORIES) spend[c.id] = 0;
  for (const t of state.transactions) {
    if (monthKey(t.date) !== key) continue;
    if (t.amount < 0 && spend[t.category] !== undefined) spend[t.category] += -t.amount;
  }
  return spend;
}

export function categoryById(id) {
  return CATEGORIES.find((c) => c.id === id) || { id, label: id, color: '#9aa0a6' };
}
