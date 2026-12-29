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

  // Demo cart persists locally with one line per selected product variant.
  const savedCart = storage.get('morbid-cart', []);
  let cart = Array.isArray(savedCart) ? savedCart.map(item => {
    if (!item || typeof item.name !== 'string') return null;
    const price = Number(item.price);
    const qty = Number(item.qty);
    if (!Number.isFinite(price) || price < 0 || !Number.isInteger(qty) || qty < 1) return null;
    return {
      name: item.name,
      price,
      qty,
      variantType: typeof item.variantType === 'string' ? item.variantType : '',
      variant: typeof item.variant === 'string' ? item.variant : ''
    };
  }).filter(Boolean) : [];
  const drawer = $('[data-cart-drawer]');
  const overlay = $('[data-cart-overlay]');
  const countNodes = $$('[data-cart-count]');
  const openButtons = $$('[data-cart-open]');
  const closeButtons = $$('[data-cart-close]');
  const cartItems = $('[data-cart-items]');
  const subtotalNode = $('[data-cart-subtotal]');
  const money = value => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);
  let lastCartFocus = null;
  const filterButtons = $$('[data-category-filter]');
  const productCards = $$('[data-product-card]');
  filterButtons.forEach(button => button.addEventListener('click', () => {
    const category = button.dataset.categoryFilter;
    filterButtons.forEach(filterButton => {
      const selected = filterButton === button;
      filterButton.classList.toggle('is-active', selected);
      filterButton.setAttribute('aria-pressed', String(selected));
    });
    productCards.forEach(card => {
      card.hidden = category !== 'all' && card.dataset.category !== category;
    });
  }));

  function openCart() {
    if (!drawer || !overlay) return;
    if (!drawer.classList.contains('is-open')) lastCartFocus = document.activeElement;
    drawer.classList.add('is-open'); overlay.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden';
    openButtons.forEach(button => button.setAttribute('aria-expanded', 'true'));
    closeButtons[0]?.focus();
  }
  function closeCart() {
    drawer?.classList.remove('is-open'); overlay?.classList.remove('is-open');
    openButtons.forEach(button => button.setAttribute('aria-expanded', 'false'));
    lastCartFocus?.focus();
    lastCartFocus = null;
    drawer?.setAttribute('aria-hidden', 'true'); document.body.style.overflow = '';
  }
  function renderCart() {
    const count = cart.reduce((sum, item) => sum + item.qty, 0);
    countNodes.forEach(node => {
      node.textContent = count;
      node.setAttribute('aria-label', `${count} item${count === 1 ? '' : 's'}`);
    });
    if (cartItems) {
      if (!cart.length) cartItems.innerHTML = '<p class="cart-empty">Your cart is empty. The night is still young.</p>';
      else cartItems.innerHTML = cart.map((item, index) => `
        <div class="cart-item">
          <div class="cart-item-copy">
            <strong>${escapeHTML(item.name)}</strong>
            ${item.variant ? `<small class="cart-item-variant">${escapeHTML(item.variantType)}: ${escapeHTML(item.variant)}</small>` : ''}
            <small>${money(item.price)} each</small>
          </div>
          <div class="cart-item-controls">
            <button type="button" data-qty="${index}" data-change="-1" aria-label="Decrease quantity">−</button>
            <span aria-label="Quantity">${item.qty}</span>
            <button type="button" data-qty="${index}" data-change="1" aria-label="Increase quantity">+</button>
            <button type="button" class="cart-item-remove" data-remove="${index}" aria-label="Remove item">REMOVE</button>
          </div>
        </div>`).join('');
    }
    if (subtotalNode) subtotalNode.textContent = money(cart.reduce((sum, item) => sum + item.price * item.qty, 0));
    storage.set('morbid-cart', cart);
  }
  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  }
  function addToCart(name, price, variantType, variant) {
    const existing = cart.find(item => item.name === name && item.variantType === variantType && item.variant === variant);
    if (existing) existing.qty += 1;
    else cart.push({ name, price, qty: 1, variantType, variant });
    renderCart();
    openCart();
  }
  openButtons.forEach(button => button.addEventListener('click', openCart));
  closeButtons.forEach(button => button.addEventListener('click', closeCart));
  overlay?.addEventListener('click', closeCart);
  document.addEventListener('keydown', event => {
    if (!drawer?.classList.contains('is-open')) return;
    if (event.key === 'Escape') {
      closeCart();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = $$('button:not([disabled]), select:not([disabled]), a[href], input:not([disabled])', drawer);
    if (!focusable.length) {
      event.preventDefault();
      drawer.focus();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
  document.addEventListener('click', event => {
    const add = event.target.closest('[data-add-to-cart]');
    if (add) {
      const name = add.dataset.productName || 'MORBID underground gear';
      const price = Number(add.dataset.price);
      const card = add.closest('[data-product-card]');
      const option = card?.querySelector('[data-product-option]');
      const variantType = card?.dataset.variantType || '';
      const variant = option?.value || '';
      if (Number.isFinite(price) && price >= 0) addToCart(name, price, variantType, variant);
    }
    const qtyButton = event.target.closest('[data-qty]');
    if (qtyButton) {
      const index = Number(qtyButton.dataset.qty);
      const item = cart[index];
      const change = Number(qtyButton.dataset.change);
      if (!item || ![-1, 1].includes(change)) return;
      item.qty += change;
      if (item.qty <= 0) cart.splice(index, 1);
      renderCart();
      return;
    }
    const removeButton = event.target.closest('[data-remove]');
    if (removeButton) {
      const index = Number(removeButton.dataset.remove);
      if (!Number.isInteger(index) || !cart[index]) return;
      cart.splice(index, 1);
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
    if (message) message.textContent = input?.value ? 'Signal received — signup is in demo mode. Connect a mailing-list service to collect addresses.' : 'Enter a valid email address.';
    form.reset();
  }));
})();
