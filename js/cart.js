(function(){
const $ = (selector, root = document) => root.querySelector(selector);
const getBase = () => document.querySelector('meta[name="asset-base"]')?.content?.trim() || '..';
const money = value => new Intl.NumberFormat('uk-UA', { style: 'currency', currency: 'UAH', maximumFractionDigits: 0 }).format(Number(value) || 0);
const getCart = () => { try { return JSON.parse(localStorage.getItem('formen_cart')) || []; } catch { return []; } };
const saveCart = cart => localStorage.setItem('formen_cart', JSON.stringify(cart));
function updateCartCount() {
  const el = $('#cart-count');
  if (el) el.textContent = String(getCart().reduce((sum, item) => sum + item.qty, 0));
}
async function fetchItems() {
  const response = await fetch(`${getBase()}/data/items.json`, { cache: 'no-store' });
  if (!response.ok) throw new Error('Не вдалося завантажити товари');
  return (await response.json()).items || [];
}
function changeQty(id, qty) {
  const cart = getCart();
  const index = cart.findIndex(item => item.id === id);
  if (qty <= 0) { if (index >= 0) cart.splice(index, 1); }
  else if (index >= 0) cart[index].qty = qty;
  else cart.push({ id, qty });
  saveCart(cart);
  updateCartCount();
}
async function renderCart() {
  const container = $('#cart-items');
  const totalEl = $('#cart-total');
  const checkout = $('#checkout-button');
  if (!container || !totalEl || !checkout) return;
  const [items, cart] = await Promise.all([fetchItems(), Promise.resolve(getCart())]);
  container.innerHTML = '';
  let total = 0;
  if (!cart.length) {
    container.innerHTML = '<div class="empty-state"><span class="empty-mark">F.</span><h2>Кошик поки порожній</h2><p>Знайди засоби для своєї щоденної рутини.</p><a class="btn" href="../index.html#catalog">До каталогу <span>↗</span></a></div>';
    totalEl.textContent = `Разом: ${money(0)}`;
    checkout.disabled = true;
    if (window.trackEvent) window.trackEvent('view_cart', { currency: 'UAH', value: 0, items: [] });
    return;
  }
  const validItems = [];
  cart.forEach(entry => {
    const item = items.find(product => product.id === entry.id);
    if (!item) return;
    const lineTotal = item.price * entry.qty;
    total += lineTotal;
    validItems.push({ item_id: String(item.id), item_name: item.name, price: item.price, quantity: entry.qty });
    const row = document.createElement('article');
    row.className = 'cart-row';
    row.innerHTML = `<img src="../images/${item.image}" alt="${item.name}" class="cart-thumb"><div class="cart-meta"><p class="product-category">${item.category.toUpperCase()}</p><h3>${item.name}</h3><span>${money(item.price)}</span><div class="cart-qty"><button type="button" data-dec="${item.id}" aria-label="Зменшити кількість">−</button><strong>${entry.qty}</strong><button type="button" data-inc="${item.id}" aria-label="Збільшити кількість">＋</button><button class="remove-item" type="button" data-remove="${item.id}">Видалити</button></div></div><strong class="cart-line">${money(lineTotal)}</strong>`;
    container.appendChild(row);
  });
  totalEl.textContent = `Разом: ${money(total)}`;
  checkout.disabled = false;
  if (window.trackEvent) window.trackEvent('view_cart', { currency: 'UAH', value: total, items: validItems });
  container.onclick = event => {
    const inc = event.target.closest('[data-inc]');
    const dec = event.target.closest('[data-dec]');
    const remove = event.target.closest('[data-remove]');
    if (inc) { const id = Number(inc.dataset.inc); const qty = getCart().find(item => item.id === id)?.qty || 0; changeQty(id, qty + 1); renderCart(); }
    if (dec) { const id = Number(dec.dataset.dec); const qty = getCart().find(item => item.id === id)?.qty || 0; changeQty(id, qty - 1); renderCart(); }
    if (remove) { changeQty(Number(remove.dataset.remove), 0); renderCart(); }
  };
  checkout.onclick = () => {
    const current = getCart();
    const value = current.reduce((sum, entry) => sum + (items.find(item => item.id === entry.id)?.price || 0) * entry.qty, 0);
    if (window.trackEvent) {
      window.trackEvent('begin_checkout', { currency: 'UAH', value, items: validItems });
      window.trackEvent('purchase', { transaction_id: `DEMO-${Date.now()}`, currency: 'UAH', value, items: validItems, demo_mode: true });
    }
    alert('Дякуємо! Це демонстраційне оформлення замовлення. Оплата та реальна покупка не здійснюються.');
    localStorage.removeItem('formen_cart');
    renderCart();
  };
}
document.addEventListener('DOMContentLoaded', () => { updateCartCount(); renderCart().catch(console.error); });
})();
