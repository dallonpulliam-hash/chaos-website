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

  // Team page: show a poster until the featured video has a usable source.
  const tapeVideo = $('[data-vhs-video]');
  const tapePoster = $('[data-vhs-poster]');
  if (tapeVideo && tapePoster) {
    const hasVideoSource = tapeVideo.hasAttribute('src') ||
      $$('source', tapeVideo).some(source => Boolean(source.getAttribute('src')));
    if (hasVideoSource) {
      tapeVideo.hidden = false;
      tapePoster.hidden = true;
      tapeVideo.addEventListener('error', () => {
        tapeVideo.hidden = true;
        tapePoster.hidden = false;
      });
    } else {
      tapeVideo.hidden = true;
      tapePoster.hidden = false;
    }
  }

  // Rider setup dossiers use sample team data until confirmed profiles are available.
  const riderProfiles = {
    jay: {
      name: 'Jay Moreno', alias: '"Graveyard Shift"', hometown: 'Tucson, AZ', stance: 'Regular',
      deck: '8.25" "Blackout" Pro Model', trucks: 'Independent Stage 11, 144mm',
      wheels: 'Spitfire Formula Four, 54mm', bearings: 'Bones Reds', grip: 'Mob Grip',
      spot: 'The Tucson Drain',
      bio: 'Jay hunts the roughest ledges after the heat breaks. One more try usually turns into one more hour.'
    },
    alex: {
      name: 'Alex Kim', alias: '"Static"', hometown: 'Phoenix, AZ', stance: 'Goofy',
      deck: '8.0" "Dead Letter" Pro Model', trucks: 'Thunder Polished, 147mm',
      wheels: 'OJ Plain Jane, 52mm', bearings: 'Bronson G3', grip: 'Jessup',
      spot: 'The Civic Center Banks',
      bio: 'Alex keeps it quick and technical, finding new lines in spots most people pass without looking.'
    },
    maya: {
      name: 'Maya Reyes', alias: '"Wrecking Crew"', hometown: 'San Diego, CA', stance: 'Regular',
      deck: '8.25" "Dead Signal" Pro Model', trucks: 'Venture V-Light, 5.6',
      wheels: 'Spitfire Formula Four, 53mm', bearings: 'Bronson G3', grip: 'Mob Grip',
      spot: 'The Harbor Wall',
      bio: 'Maya brings a stubborn eye for lines and a calm approach to spots that look impossible at first glance.'
    },
    drew: {
      name: 'Drew Taylor', alias: '"Ditch Witch"', hometown: 'Denver, CO', stance: 'Goofy',
      deck: '8.5" "Grave Shift" Pro Model', trucks: 'Independent Stage 11, 159mm',
      wheels: 'Spitfire Formula Four, 56mm', bearings: 'Bones Reds', grip: 'Mob Grip',
      spot: 'The South Platte Ditch',
      bio: 'Drew likes wide turns, crusty transitions, and the kind of terrain that leaves a mark on the board.'
    },
    sam: {
      name: 'Sam Lee', alias: '"Afterhours"', hometown: 'Portland, OR', stance: 'Regular',
      deck: '8.25" "Last Rites" Pro Model', trucks: 'Thunder Polished, 148mm',
      wheels: 'Bones STF, 54mm', bearings: 'Bones Reds', grip: 'Jessup',
      spot: 'The Burnside underpass',
      bio: 'Sam is usually the last one at the spot, stacking quiet lines under streetlights and filming the walk home.'
    },
    casey: {
      name: 'Casey Rivers', alias: '"Dead Air"', hometown: 'Austin, TX', stance: 'Goofy',
      deck: '8.0" "Dead Letter" Pro Model', trucks: 'Venture V-Light, 5.2',
      wheels: 'OJ Plain Jane, 52mm', bearings: 'Bronson G3', grip: 'Mob Grip',
      spot: 'The east-side loading docks',
      bio: 'Casey turns forgotten loading zones into a session and never leaves before trying the line one last time.'
    }
  };
  const riderModal = $('[data-rider-modal]');
  if (riderModal) {
    const riderDialog = $('[data-rider-dialog]', riderModal);
    const riderClose = $('[data-rider-close]', riderModal);
    let riderReturnFocus = null;
    let bodyOverflowBeforeRiderModal = '';

    function openRiderModal(card) {
      const rider = riderProfiles[card.dataset.riderId];
      if (!rider || !riderDialog) return;
      const fields = {
        '[data-rider-name]': rider.name,
        '[data-rider-alias]': `AKA ${rider.alias}`,
        '[data-rider-hometown]': rider.hometown,
        '[data-rider-stance]': rider.stance,
        '[data-rider-deck]': rider.deck,
        '[data-rider-trucks]': rider.trucks,
        '[data-rider-wheels]': rider.wheels,
        '[data-rider-bearings]': rider.bearings,
        '[data-rider-grip]': rider.grip,
        '[data-rider-spot]': rider.spot,
        '[data-rider-bio]': rider.bio
      };
      Object.entries(fields).forEach(([selector, value]) => {
        const field = $(selector, riderModal);
        if (field) field.textContent = value;
      });
      riderReturnFocus = document.activeElement;
      bodyOverflowBeforeRiderModal = document.body.style.overflow;
      riderModal.hidden = false;
      document.body.style.overflow = 'hidden';
      riderClose?.focus();
    }

    function closeRiderModal() {
      if (!riderModal || riderModal.hidden) return;
      riderModal.hidden = true;
      document.body.style.overflow = bodyOverflowBeforeRiderModal;
      if (riderReturnFocus && typeof riderReturnFocus.focus === 'function') riderReturnFocus.focus();
      riderReturnFocus = null;
    }

    document.addEventListener('click', event => {
      const card = event.target.closest('[data-rider-id]');
      if (card) openRiderModal(card);
    });
    riderClose?.addEventListener('click', closeRiderModal);
    riderModal.addEventListener('click', event => {
      if (event.target === riderModal) closeRiderModal();
    });
    document.addEventListener('keydown', event => {
      if (riderModal.hidden) return;
      if (event.key === 'Escape') {
        closeRiderModal();
        return;
      }
      if (event.key !== 'Tab' || !riderDialog) return;
      const focusable = $$('button:not([disabled]), a[href]', riderDialog)
        .filter(element => !element.hasAttribute('hidden'));
      if (!focusable.length) {
        event.preventDefault();
        riderDialog.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || !riderDialog.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
  }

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
