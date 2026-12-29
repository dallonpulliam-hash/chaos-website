/* MORBID shared interactions: theme, mobile nav, cart, newsletter */
(() => {
  'use strict';
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
  const storage = {
    get(key, fallback) { try { const value = localStorage.getItem(key); return value ? JSON.parse(value) : fallback; } catch { return fallback; } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} }
  };

  // Theme: explicit saved preference wins; otherwise use the system setting.
  const savedTheme = storage.get('morbid-theme', null);
  const initialTheme = savedTheme || (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
  document.documentElement.dataset.theme = initialTheme;
  const themeToggle = $('[data-theme-toggle]');
  function syncThemeLabel() {
    const light = document.documentElement.dataset.theme === 'light';
    const icon = $('[data-theme-icon]');
    const label = $('[data-theme-label]');
    if (icon) icon.textContent = light ? '☼' : '◐';
    if (label) label.textContent = light ? 'Light' : 'Dark';
  }
  syncThemeLabel();
  themeToggle?.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    document.documentElement.dataset.theme = next;
    storage.set('morbid-theme', next);
    syncThemeLabel();
  });

  // Mobile navigation
  const mobileToggle = $('[data-mobile-toggle]');
  const mobileNav = $('[data-mobile-nav]');
  mobileToggle?.addEventListener('click', () => {
    const expanded = mobileToggle.getAttribute('aria-expanded') === 'true';
    mobileToggle.setAttribute('aria-expanded', String(!expanded));
    if (mobileNav) mobileNav.hidden = expanded;
  });

  // Demo cart persists locally. Product buttons use data-add-to-cart, data-product-name, data-price.
  let cart = storage.get('morbid-cart', []);
  const drawer = $('[data-cart-drawer]');
  const overlay = $('[data-cart-overlay]');
  const countNodes = $$('[data-cart-count]');
  const openButtons = $$('[data-cart-open]');
  const closeButtons = $$('[data-cart-close]');
  const cartItems = $('[data-cart-items]');
  const subtotalNode = $('[data-cart-subtotal]');
  const money = value => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);
  function openCart() {
    if (!drawer || !overlay) return;
    drawer.classList.add('is-open'); overlay.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden';
    closeButtons[0]?.focus();
  }
  function closeCart() {
    drawer?.classList.remove('is-open'); overlay?.classList.remove('is-open');
    drawer?.setAttribute('aria-hidden', 'true'); document.body.style.overflow = '';
  }
  function renderCart() {
    const count = cart.reduce((sum, item) => sum + item.qty, 0);
    countNodes.forEach(node => node.textContent = count);
    if (cartItems) {
      if (!cart.length) cartItems.innerHTML = '<p class="cart-empty">Your cart is empty. Find something worth skating.</p>';
      else cartItems.innerHTML = cart.map((item, index) => `
        <div class="cart-item">
          <div><strong>${escapeHTML(item.name)}</strong><small>${money(item.price)} each</small></div>
          <div class="cart-item-controls">
            <button type="button" data-qty="${index}" data-change="-1" aria-label="Decrease quantity">−</button>
            <span>${item.qty}</span>
            <button type="button" data-qty="${index}" data-change="1" aria-label="Increase quantity">+</button>
          </div>
        </div>`).join('');
    }
    if (subtotalNode) subtotalNode.textContent = money(cart.reduce((sum, item) => sum + item.price * item.qty, 0));
    storage.set('morbid-cart', cart);
  }
  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  }
  function addToCart(name, price) {
    const existing = cart.find(item => item.name === name);
    if (existing) existing.qty += 1;
    else cart.push({ name, price, qty: 1 });
    renderCart();
    openCart();
  }
  openButtons.forEach(button => button.addEventListener('click', openCart));
  closeButtons.forEach(button => button.addEventListener('click', closeCart));
  overlay?.addEventListener('click', closeCart);
  document.addEventListener('keydown', event => { if (event.key === 'Escape') closeCart(); });
  document.addEventListener('click', event => {
    const add = event.target.closest('[data-add-to-cart]');
    if (add) {
      const name = add.dataset.productName || 'MORBID product';
      const price = Number(add.dataset.price);
      if (Number.isFinite(price) && price >= 0) addToCart(name, price);
    }
    const qtyButton = event.target.closest('[data-qty]');
    if (qtyButton) {
      const index = Number(qtyButton.dataset.qty);
      const item = cart[index];
      if (!item) return;
      item.qty += Number(qtyButton.dataset.change);
      if (item.qty <= 0) cart.splice(index, 1);
      renderCart();
    }
  });
  $('[data-cart-clear]')?.addEventListener('click', () => { cart = []; renderCart(); });
  $('[data-cart-checkout]')?.addEventListener('click', () => {
    const message = $('[data-checkout-message]');
    if (message) message.textContent = cart.length ? 'Demo checkout only — connect a payment provider before accepting orders.' : 'Your cart is empty.';
  });
  renderCart();

  // Newsletter demo: validates and acknowledges locally; connect a mailing-list provider for real subscriptions.
  $$('[data-newsletter-form]').forEach(form => form.addEventListener('submit', event => {
    event.preventDefault();
    const input = $('input[type="email"]', form);
    const message = $('[data-newsletter-message]', form);
    if (message) message.textContent = input?.value ? 'Thanks — newsletter signup is in demo mode. Connect your mailing-list service to collect subscribers.' : 'Enter a valid email address.';
    form.reset();
  }));
})();
