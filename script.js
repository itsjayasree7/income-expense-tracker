// ---------- 1. DOM elements ----------
const form = document.getElementById('transaction-form');
const descriptionInput = document.getElementById('description');
const amountInput = document.getElementById('amount');
const typeInput = document.getElementById('type');
const categoryInput = document.getElementById('category');
const dateInput = document.getElementById('date');
const errorMessage = document.getElementById('error-message');
const list = document.getElementById('transaction-list');
const emptyState = document.getElementById('empty-state');
const filterSelect = document.getElementById('filter');
const totalIncomeEl = document.getElementById('total-income');
const totalExpensesEl = document.getElementById('total-expenses');
const balanceEl = document.getElementById('balance');

// ---------- 2. Storage (must come before the state line) ----------
const STORAGE_KEY = 'transactions';

const saveTransactions = () =>
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));

const loadTransactions = () => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return []; // corrupted data -> start fresh
  }
};

// ---------- 3. State ----------
let transactions = loadTransactions();

// ---------- 4. Helpers ----------
const formatMoney = (n) => n.toFixed(2);

// Stops user text from being run as HTML
const escapeHtml = (text) =>
  text.replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));

// Returns an error message, or '' if everything is valid
const validate = (description, amountRaw, date) => {
  if (description === '' || amountRaw === '' || date === '') {
    return 'All fields are required.';
  }
  const amount = Number(amountRaw);
  if (Number.isNaN(amount) || amount <= 0) {
    return 'Amount must be a positive number.';
  }
  return '';
};

// filter + reduce: sum the amounts of one type
const calculateTotals = () => {
  const sumOf = (type) =>
    transactions
      .filter((t) => t.type === type)
      .reduce((total, t) => total + t.amount, 0);

  const income = sumOf('income');
  const expenses = sumOf('expense');
  return { income, expenses, balance: income - expenses };
};

// ---------- 5. Render (redraws the whole page from the data) ----------
const render = () => {
  // Summary cards (destructuring)
  const { income, expenses, balance } = calculateTotals();
  totalIncomeEl.textContent = formatMoney(income);
  totalExpensesEl.textContent = formatMoney(expenses);
  balanceEl.textContent = formatMoney(balance);

  // Apply the filter dropdown
  const filter = filterSelect.value;
  const visible =
    filter === 'all' ? transactions : transactions.filter((t) => t.type === filter);

  // Build the list with template literals
  list.innerHTML = visible
    .map(
      ({ id, description, amount, type, category, date }) => `
      <li class="${type}">
        <div>
          <strong>${escapeHtml(description)}</strong><br>
          <small>${category} · ${date}</small>
        </div>
        <span class="amount-${type}">${type === 'income' ? '+' : '-'}${formatMoney(amount)}</span>
        <button class="delete-btn" data-id="${id}" aria-label="Delete ${escapeHtml(description)}">Delete</button>
      </li>`
    )
    .join('');

  // Empty state
  emptyState.hidden = visible.length > 0;
};

// ---------- 6. Actions ----------
const addTransaction = (e) => {
  e.preventDefault(); // stop the page reloading

  const description = descriptionInput.value.trim();
  const amountRaw = amountInput.value.trim();
  const date = dateInput.value;

  const error = validate(description, amountRaw, date);
  if (error) {
    errorMessage.textContent = error;
    return;
  }
  errorMessage.textContent = '';

  transactions.push({
    id: Date.now(),
    description,
    amount: Number(amountRaw), // string -> number
    type: typeInput.value,
    category: categoryInput.value,
    date,
  });

  saveTransactions();
  render();
  form.reset();
};

const deleteTransaction = (id) => {
  transactions = transactions.filter((t) => t.id !== id);
  saveTransactions();
  render();
};

// ---------- 7. Events ----------
form.addEventListener('submit', addTransaction);
filterSelect.addEventListener('change', render);

// Event delegation: ONE listener on the list handles every Delete button
list.addEventListener('click', (e) => {
  const button = e.target.closest('.delete-btn');
  if (!button) return;
  deleteTransaction(Number(button.dataset.id));
});

// ---------- 8. First draw ----------
render();