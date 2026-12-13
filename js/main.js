const $ = (selector, root = document) => root.querySelector(selector);

function getBase() {
  const meta = document.querySelector('meta[name="asset-base"]');
  return meta?.content?.trim() || (location.pathname.includes('/pages/') ? '..' : '.');
}

function money(value) {
  return new Intl.NumberFormat('uk-UA', { style: 'currency', currency: 'UAH', maximumFractionDigits: 0 }).format(Number(value) || 0);
}

function getCart() {
  try { return JSON.parse(localStorage.getItem('formen_cart')) || []; }
  catch { return []; }
}

function saveCart(cart) { localStorage.setItem('formen_cart', JSON.stringify(cart)); }

function updateCartCount() {
  const count = getCart().reduce((sum, item) => sum + (Number(item.qty) || 0), 0);
  const element = $('#cart-count');
  if (element) element.textContent = String(count);
}

function showToast(message) {
  let toast = $('.toast-message');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'toast-message';
    toast.setAttribute('role', 'status');
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(window.formenToastTimer);
  window.formenToastTimer = setTimeout(() => toast.classList.remove('visible'), 2400);
}

function addToCart(id, items) {
  const item = items.find(product => product.id === id);
  if (!item) return;
  const cart = getCart();
  const existing = cart.find(product => product.id === id);
  if (existing) existing.qty += 1;
  else cart.push({ id, qty: 1 });
  saveCart(cart);
  updateCartCount();
  if (window.trackEvent) window.trackEvent('add_to_cart', { currency: 'UAH', value: item.price, items: [{ item_id: String(item.id), item_name: item.name, price: item.price, quantity: 1 }] });
  showToast(`${item.name} додано до кошика`);
}

async function fetchItems() {
  const response = await fetch(`${getBase()}/data/items.json`, { cache: 'no-store' });
  if (!response.ok) throw new Error('Не вдалося завантажити каталог товарів.');
  const data = await response.json();
  return Array.isArray(data.items) ? data.items : [];
}

function productCard(item, base, compact = false) {
  const card = document.createElement('article');
  card.className = compact ? 'mini-card' : 'product-card';
  const categoryPage = item.category === 'sets' ? 'hair' : item.category;
  const categoryHref = base === '.' ? `pages/${categoryPage}.html` : `${categoryPage}.html`;
  card.innerHTML = `
    <a class="product-image" href="${categoryHref}" aria-label="Переглянути категорію ${item.category}">
      <img loading="lazy" src="${base}/images/${item.image}" alt="${item.name} FORMEN">
      ${item.featured ? '<span class="product-tag">ВИБІР FORMEN</span>' : ''}
    </a>
    <div class="product-info">
      <p class="product-category">${categoryLabel(item.category)}</p>
      <h3>${item.name}</h3>
      ${compact ? '' : `<p class="product-description">${item.description || ''}</p>`}
      <div class="product-bottom"><strong>${money(item.price)}</strong><button class="add-button" type="button" data-add="${item.id}" aria-label="Додати ${item.name} до кошика">Додати <span>＋</span></button></div>
    </div>`;
  return card;
}

function categoryLabel(category) {
  return ({ hair: 'ВОЛОССЯ', beard: 'БОРОДА', face: 'ОБЛИЧЧЯ', body: 'ТІЛО', sets: 'НАБОРИ' })[category] || 'ДОГЛЯД';
}

async function renderProducts() {
  const container = $('#product-list');
  if (!container) return;
  const items = await fetchItems();
  const category = $('main')?.dataset?.category || '';
  const visible = category ? items.filter(item => item.category === category) : items;
  container.innerHTML = '';
  visible.forEach(item => container.appendChild(productCard(item, getBase())));
  if (window.trackEvent && visible.length) {
    window.trackEvent('view_item_list', { item_list_name: category ? categoryLabel(category) : 'Усі товари FORMEN', items: visible.map(item => ({ item_id: String(item.id), item_name: item.name, price: item.price })) });
  }
  container.addEventListener('click', event => {
    const button = event.target.closest('[data-add]');
    if (button) addToCart(Number(button.dataset.add), items);
  });
}

async function renderFeatured() {
  const container = $('#mini-carousel');
  if (!container) return;
  const items = await fetchItems();
  const featured = items.filter(item => item.featured);
  container.innerHTML = '';
  featured.forEach(item => container.appendChild(productCard(item, getBase(), true)));
  container.addEventListener('click', event => {
    const button = event.target.closest('[data-add]');
    if (button) addToCart(Number(button.dataset.add), items);
  });
  $('#mini-prev')?.addEventListener('click', () => container.scrollBy({ left: -300, behavior: 'smooth' }));
  $('#mini-next')?.addEventListener('click', () => container.scrollBy({ left: 300, behavior: 'smooth' }));
}

function initNavigation() {
  const button = $('#nav-toggle');
  const nav = $('#site-nav');
  if (!button || !nav) return;
  button.addEventListener('click', () => {
    const opened = nav.classList.toggle('open');
    button.setAttribute('aria-expanded', String(opened));
  });
  nav.addEventListener('click', event => {
    if (event.target.closest('a')) {
      nav.classList.remove('open');
      button.setAttribute('aria-expanded', 'false');
    }
  });
}

document.addEventListener('DOMContentLoaded', async () => {
  updateCartCount();
  initNavigation();
  try {
    await Promise.all([renderFeatured(), renderProducts()]);
  } catch (error) {
    console.error(error);
    const container = $('#product-list');
    if (container) container.innerHTML = '<p class="muted">Не вдалося завантажити товари. Оновіть сторінку.</p>';
  }
});
