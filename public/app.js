const content = document.querySelector('#content');
const dialog = document.querySelector('#dialog');
const form = document.querySelector('#modal-form');
const money = cents => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const initial = { balance: 1248050, transactions: [
  { name: 'Direct deposit', category: 'Income', cents: 325000, date: 'Dec 20, 2026', icon: '↙' },
  { name: 'Whole Foods Market', category: 'Groceries', cents: -8642, date: 'Dec 19, 2026', icon: '◎' },
  { name: 'Spotify', category: 'Subscription', cents: -1199, date: 'Dec 18, 2026', icon: '♫' },
  { name: 'Alex Morgan', category: 'Transfer', cents: -12500, date: 'Dec 17, 2026', icon: '↗' }
] };
let data;
try { data = JSON.parse(localStorage.getItem('neo-bank-v1')) || initial; } catch { data = initial; }
let cards = [], accountList = [], cardError = '', accountError = '', loading = true;
let view = 'overview';
const views = { overview: 'Overview', accounts: 'Accounts', cards: 'Cards', transfers: 'Move money', activity: 'Transactions' };
const save = () => localStorage.setItem('neo-bank-v1', JSON.stringify(data));
const button = (action, label, extra = '') => `<button type="button" class="btn ${extra}" data-action="${action}">${label}</button>`;
const heading = (title, description, action = '') => `<div class="heading"><div><h1>${title}</h1><p>${description}</p></div>${action}</div>`;
function cardMarkup(card) {
  return `<div class="bank-card"><div class="card-top"><strong>neo bank</strong><span class="card-type">SANDBOX</span></div><div class="chip"></div><div class="card-number">•••• &nbsp; •••• &nbsp; ${escape(card.last4)}</div><div class="card-bottom"><small>${escape(card.name.toUpperCase())}</small><b>VIRTUAL</b></div></div><div class="card-meta"><span>${escape(card.type)} card</span><span class="pill ${card.state !== 'OPEN' ? 'frozen' : ''}">${escape(card.state)}</span></div>`;
}
function balancePanel() {
  return `<section class="balance"><div><span class="balance-label">Available demo balance</span><h2>${money(data.balance)}</h2><div class="account-line"><strong>Checking account</strong> · •••• 4821</div></div><div class="balance-actions">${button('send', '↗ &nbsp; Send money', 'light')}${button('receive', '↙ &nbsp; Add money', 'ghost')}${button('details', 'Account details', 'ghost')}</div></section>`;
}
function transactions(limit) {
  const list = limit ? data.transactions.slice(0, limit) : data.transactions;
  return `<section class="panel activity"><div class="panel-head"><h2>${limit ? 'Recent activity' : 'Transaction history'}</h2>${limit ? '<button class="link" data-view="activity">View all →</button>' : ''}</div><div class="tx table-head"><span>Transaction</span><span>Date</span><span>Status</span><span>Amount</span></div>${list.map(tx => `<div class="tx"><div class="tx-person"><span class="tx-icon">${escape(tx.icon)}</span><div><b>${escape(tx.name)}</b><small>${escape(tx.category)}</small></div></div><span class="muted">${escape(tx.date)}</span><span><span class="pill">Completed</span></span><span class="amount ${tx.cents > 0 ? 'positive' : ''}">${tx.cents > 0 ? '+' : '−'}${money(Math.abs(tx.cents))}</span></div>`).join('')}</section>`;
}
function cardStatus() { return loading ? 'Connecting to Lithic sandbox…' : cardError || 'No sandbox cards yet.'; }
function render() {
  document.querySelector('#breadcrumb').textContent = views[view];
  document.querySelectorAll('.nav').forEach(nav => nav.classList.toggle('active', nav.dataset.view === view));
  if (view === 'overview') {
    const income = data.transactions.reduce((total, tx) => total + Math.max(tx.cents, 0), 0);
    const expenses = data.transactions.reduce((total, tx) => total + Math.max(-tx.cents, 0), 0);
    content.innerHTML = heading('Your money, in focus.', 'Here’s an overview of your personal banking.', button('send', '+ New transfer', 'primary')) + `<div class="grid">${balancePanel()}<section class="panel"><div class="panel-head"><h2>Your cards</h2><button class="link" data-view="cards">Manage cards →</button></div>${cards.length ? cardMarkup(cards[0]) : `<p class="empty">${escape(cardStatus())}</p>${button('issue', '+ Issue sandbox card', 'primary')}`}</section></div><div class="stats"><div class="stat"><span class="stat-icon">↙</span><div><small>Demo money in</small><b>${money(income)}</b></div></div><div class="stat"><span class="stat-icon">↗</span><div><small>Demo money out</small><b>${money(expenses)}</b></div></div><div class="stat"><span class="stat-icon">▣</span><div><small>Sandbox cards</small><b>${cards.length}</b></div></div></div>${transactions(5)}`;
  } else if (view === 'cards') {
    content.innerHTML = heading('Cards', 'Manage your Lithic sandbox virtual cards.', button('issue', '+ Issue virtual card', 'primary')) + `<div class="cards-grid">${cards.length ? cards.map(card => `<section class="panel">${cardMarkup(card)}<div class="card-actions">${['OPEN', 'PAUSED'].includes(card.state) ? button(`${card.state === 'OPEN' ? 'pause' : 'resume'}:${card.token}`, card.state === 'OPEN' ? 'Freeze card' : 'Unfreeze card') : ''}</div></section>`).join('') : `<section class="panel"><p class="empty">${escape(cardStatus())}</p></section>`}</div>`;
  } else if (view === 'accounts') {
    content.innerHTML = heading('Accounts', 'View your demo checking account and Lithic financial accounts.') + `<div class="grid">${balancePanel()}<section class="panel"><h2>Lithic financial accounts</h2>${loading ? '<p class="empty">Connecting…</p>' : accountError ? `<p class="empty">${escape(accountError)}</p>` : accountList.length ? accountList.map(a => `<div class="detail"><span>${escape(a.name || a.type)}</span><b>${escape(a.status)} ${a.last4 ? `· •••• ${escape(a.last4)}` : ''}</b></div>`).join('') : '<p class="empty">No financial accounts are provisioned in your Lithic sandbox yet.</p>'}</section></div>`;
  } else if (view === 'transfers') {
    content.innerHTML = heading('Move money', 'Practice sending and receiving money with your demo account.') + `<div class="actions-grid"><button class="action-tile" data-action="send"><span class="stat-icon">↗</span><b>Send money</b><small>Simulate an outgoing transfer</small></button><button class="action-tile" data-action="receive"><span class="stat-icon">↙</span><b>Add money</b><small>Simulate a deposit</small></button><button class="action-tile" data-action="details"><span class="stat-icon">▤</span><b>Account details</b><small>View demo account information</small></button></div>${transactions(5)}`;
  } else content.innerHTML = heading('Transactions', 'Review your simulated transaction history.') + transactions();
}
async function api(url, method = 'GET') {
  const response = await fetch(url, { method });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Request failed');
  return result;
}
async function refresh() {
  const results = await Promise.allSettled([api('/api/cards'), api('/api/accounts')]);
  if (results[0].status === 'fulfilled') { cards = results[0].value.cards; cardError = ''; } else cardError = results[0].reason.message;
  if (results[1].status === 'fulfilled') { accountList = results[1].value.accounts; accountError = ''; } else accountError = results[1].reason.message;
  loading = false; render();
}
let toastTimer;
function toast(message) { const el = document.querySelector('#toast'); el.textContent = message; el.classList.add('visible'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('visible'), 3500); }
let action;
function openModal(next) {
  action = next;
  const transfer = next === 'send' || next === 'receive';
  let html;
  if (transfer) html = `<h2>${next === 'send' ? 'Send money' : 'Add money'}</h2><p>Demo transaction using simulated funds.</p><label for="name">${next === 'send' ? 'Recipient' : 'Source'}</label><input id="name" name="name" required maxlength="80" placeholder="${next === 'send' ? 'Recipient name' : 'Deposit source'}"><label for="amount">Amount (USD)</label><input id="amount" name="amount" type="number" min="0.01" max="1000000" step="0.01" required placeholder="0.00"><p class="form-error" id="error"></p><button class="btn primary" type="submit">Confirm demo ${next === 'send' ? 'transfer' : 'deposit'}</button>`;
  else if (next === 'details') html = `<h2>Demo checking account</h2><p>Account details for the simulated dashboard.</p><div class="account-details"><div class="detail"><span>Currency</span><b>USD</b></div><div class="detail"><span>Account ending</span><b>4821</b></div><div class="detail"><span>Balance</span><b>${money(data.balance)}</b></div></div>`;
  else html = `<h2>${next === 'issue' ? 'Issue a virtual card' : next.startsWith('pause') ? 'Freeze card' : 'Unfreeze card'}</h2><p>This action will update your Lithic sandbox.</p><p class="form-error" id="error"></p><button type="submit" class="btn primary">Confirm</button>`;
  document.querySelector('#modal-content').innerHTML = html; dialog.showModal();
}
document.addEventListener('click', event => {
  const nav = event.target.closest('[data-view]');
  if (nav) { location.hash = nav.dataset.view; return; }
  const trigger = event.target.closest('[data-action]'); if (trigger) openModal(trigger.dataset.action);
  if (event.target.closest('.close')) dialog.close();
});
form.addEventListener('submit', async event => {
  event.preventDefault();
  const submit = form.querySelector('[type=submit]'); if (!submit || submit.disabled) return;
  const error = form.querySelector('#error');
  if (action === 'send' || action === 'receive') {
    const name = form.elements.name.value.trim(), cents = Math.round(Number(form.elements.amount.value) * 100);
    if (!name || !Number.isSafeInteger(cents) || cents <= 0 || (action === 'send' && cents > data.balance)) { error.textContent = 'Enter a valid name and amount within your available balance.'; return; }
    const signed = action === 'send' ? -cents : cents;
    data.balance += signed; data.transactions.unshift({ name, cents: signed, date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }), category: action === 'send' ? 'Transfer' : 'Deposit', icon: action === 'send' ? '↗' : '↙' });
    save(); render(); dialog.close(); toast('Demo transaction completed'); return;
  }
  submit.disabled = true;
  try {
    const [operation, token] = action.split(':');
    await api(operation === 'issue' ? '/api/cards' : `/api/cards/${token}/${operation}`, 'POST');
    dialog.close(); toast('Lithic sandbox card updated'); await refresh();
  } catch (err) { error.textContent = err.message; submit.disabled = false; }
});
function navigate() { const next = location.hash.slice(1); view = views[next] ? next : 'overview'; render(); }
window.addEventListener('hashchange', navigate); navigate(); refresh();
