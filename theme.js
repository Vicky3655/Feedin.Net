/* Feedin shared runtime: Light/Dark theme modes, cart drawer, mobile menu, toast, image fallback */
(function () {
  const THEME_KEY = 'feedin_theme';
  const CART_KEY = 'restaurant_cart';

  function getPreferredTheme() {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {}
    return 'dark';
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {}
    document.querySelectorAll('[data-theme-opt]').forEach((btn) => {
      const active = btn.getAttribute('data-theme-opt') === theme;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  // Apply theme immediately to avoid flash
  document.documentElement.setAttribute('data-theme', getPreferredTheme());

  function readCart() {
    try {
      const raw = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
      return Array.isArray(raw) ? raw : [];
    } catch {
      return [];
    }
  }

  function writeCart(cart) {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {}
  }

  function showToast(message, type) {
    let toast = document.getElementById('toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'toast';
      toast.className = 'toast body-5';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.className = 'toast body-5' + (type ? ' ' + type : '');
    requestAnimationFrame(() => toast.classList.add('show'));
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => toast.classList.remove('show'), 3000);
  }

  function updateCartUI() {
    const cart = readCart();
    const totalCount = cart.reduce((sum, item) => sum + item.quantity, 0);
    const totalPrice = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

    document.querySelectorAll('.cart-count').forEach((el) => {
      el.textContent = String(totalCount);
    });

    const totalEl = document.getElementById('cart-total-price');
    if (totalEl) totalEl.textContent = '₦' + totalPrice.toLocaleString();

    const container = document.getElementById('cart-items-container');
    if (!container) return;

    container.innerHTML = '';
    if (cart.length === 0) {
      container.innerHTML = `
        <div class="cart-empty">
          <svg class="icon icon-lg" viewBox="0 0 256 256" aria-hidden="true">
            <rect x="32" y="72" width="192" height="144" rx="8"/>
            <path d="M88,104V72a40,40,0,0,1,80,0v32"/>
          </svg>
          <p class="title-3" style="color: var(--color-text-primary);">Your bag is empty</p>
          <p class="body-6">Add dishes from the menu to build your WhatsApp order.</p>
          <a href="menu.html" class="btn btn-secondary button-sm">Browse menu</a>
        </div>`;
      return;
    }

    cart.forEach((item, index) => {
      const wrap = document.createElement('div');
      wrap.className = 'cart-item-row';

      const row = document.createElement('div');
      row.className = 'cart-item';

      const info = document.createElement('div');
      info.className = 'cart-item-info';

      const nameEl = document.createElement('span');
      nameEl.className = 'title-4';
      nameEl.style.color = 'var(--color-text-primary)';
      nameEl.textContent = item.name;

      const priceEl = document.createElement('span');
      priceEl.className = 'caption-2 mono-num';
      priceEl.style.color = 'var(--color-text-info)';
      priceEl.textContent = '₦' + (item.price * item.quantity).toLocaleString();

      info.appendChild(nameEl);
      info.appendChild(priceEl);

      const stepper = document.createElement('div');
      stepper.className = 'qty-stepper';

      const decBtn = document.createElement('button');
      decBtn.type = 'button';
      decBtn.className = 'qty-btn';
      decBtn.setAttribute('aria-label', 'Decrease quantity of ' + item.name);
      decBtn.innerHTML =
        '<svg class="icon icon-sm" viewBox="0 0 256 256" aria-hidden="true"><line x1="40" y1="128" x2="216" y2="128"/></svg>';
      decBtn.addEventListener('click', () => updateQuantity(item.name, -1));

      const qtySpan = document.createElement('span');
      qtySpan.className = 'qty-count body-5 mono-num';
      qtySpan.textContent = String(item.quantity);

      const incBtn = document.createElement('button');
      incBtn.type = 'button';
      incBtn.className = 'qty-btn';
      incBtn.setAttribute('aria-label', 'Increase quantity of ' + item.name);
      incBtn.innerHTML =
        '<svg class="icon icon-sm" viewBox="0 0 256 256" aria-hidden="true"><line x1="40" y1="128" x2="216" y2="128"/><line x1="128" y1="40" x2="128" y2="216"/></svg>';
      incBtn.addEventListener('click', () => updateQuantity(item.name, 1));

      stepper.appendChild(decBtn);
      stepper.appendChild(qtySpan);
      stepper.appendChild(incBtn);

      row.appendChild(info);
      row.appendChild(stepper);
      wrap.appendChild(row);

      if (index < cart.length - 1) {
        const div = document.createElement('div');
        div.className = 'divider';
        wrap.appendChild(div);
      }

      container.appendChild(wrap);
    });
  }

  function addToCart(name, price, openDrawer = true) {
    const cart = readCart();
    const existing = cart.find((i) => i.name === name);
    if (existing) {
      existing.quantity += 1;
    } else {
      cart.push({ name, price, quantity: 1 });
    }
    writeCart(cart);
    updateCartUI();
    showToast('Added ' + name + ' to your bag', 'success');
    if (openDrawer) setCartOpen(true);
  }

  function updateQuantity(name, delta) {
    let cart = readCart();
    const item = cart.find((i) => i.name === name);
    if (item) {
      item.quantity += delta;
      if (item.quantity <= 0) {
        cart = cart.filter((i) => i.name !== name);
      }
    }
    writeCart(cart);
    updateCartUI();
  }

  function clearCart() {
    writeCart([]);
    updateCartUI();
    showToast('Bag cleared');
  }

  function setCartOpen(open) {
    const drawer = document.getElementById('cart-sidebar');
    const backdrop = document.getElementById('cart-backdrop');
    if (!drawer || !backdrop) return;
    drawer.classList.toggle('open', open);
    backdrop.classList.toggle('open', open);
    drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
  }

  function toggleCart() {
    const drawer = document.getElementById('cart-sidebar');
    if (!drawer) {
      window.location.href = 'menu.html';
      return;
    }
    setCartOpen(!drawer.classList.contains('open'));
  }

  function checkoutOrder() {
    const cart = readCart();
    if (cart.length === 0) {
      showToast('Your bag is empty. Add dishes first.', 'error');
      return;
    }
    let message = "Hello Feedin! I'd like to place an order:\n\n";
    let total = 0;
    cart.forEach((item) => {
      const subtotal = item.price * item.quantity;
      message += `• ${item.quantity}x ${item.name} — ₦${subtotal.toLocaleString()}\n`;
      total += subtotal;
    });
    message += `\nTotal: ₦${total.toLocaleString()}`;
    const url = `https://wa.me/2348133876786?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  function attachImageFallbacks() {
    document.querySelectorAll('img[data-fallback]').forEach((img) => {
      const replace = () => {
        if (img.dataset.replaced) return;
        img.dataset.replaced = 'true';
        const fallback = document.createElement('div');
        fallback.className = 'img-fallback';
        fallback.innerHTML = `
          <svg class="icon icon-lg" viewBox="0 0 256 256" aria-hidden="true">
            <rect x="32" y="48" width="192" height="160" rx="8"/>
            <circle cx="96" cy="100" r="16"/>
            <path d="M224,160l-48-48L64,208"/>
          </svg>
          <span class="caption-2">${img.getAttribute('alt') || 'Image unavailable'}</span>`;
        img.replaceWith(fallback);
      };
      img.addEventListener('error', replace);
      if (img.complete && img.naturalWidth === 0) replace();
    });
  }

  window.Feedin = {
    applyTheme,
    addToCart,
    updateQuantity,
    clearCart,
    toggleCart,
    setCartOpen,
    checkoutOrder,
    showToast,
    updateCartUI,
  };

  // Backwards-compatible globals used in inline handlers
  window.addToCart = addToCart;
  window.updateQuantity = updateQuantity;
  window.toggleCart = toggleCart;
  window.checkoutOrder = checkoutOrder;
  window.showToast = showToast;

  document.addEventListener('DOMContentLoaded', () => {
    applyTheme(getPreferredTheme());
    updateCartUI();
    attachImageFallbacks();

    document.querySelectorAll('[data-theme-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        applyTheme(btn.getAttribute('data-theme-opt'));
      });
    });

    const menuBtn = document.getElementById('mobile-menu-toggle');
    const drawer = document.getElementById('mobile-drawer');
    const closeMobileDrawer = () => {
      if (drawer && menuBtn) {
        drawer.classList.remove('open');
        menuBtn.setAttribute('aria-expanded', 'false');
      }
    };
    if (menuBtn && drawer) {
      menuBtn.addEventListener('click', () => {
        const isOpen = drawer.classList.toggle('open');
        menuBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      });
      drawer.querySelectorAll('.nav-link').forEach((link) => {
        link.addEventListener('click', closeMobileDrawer);
      });
    }

    document.querySelectorAll('.filter-bar .filter-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        if (window.innerWidth <= 768 && typeof tab.scrollIntoView === 'function') {
          tab.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        }
      });
    });

    const backdrop = document.getElementById('cart-backdrop');
    if (backdrop) {
      backdrop.addEventListener('click', () => setCartOpen(false));
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeMobileDrawer();
        setCartOpen(false);
        const lb = document.getElementById('modal');
        if (lb && lb.classList.contains('open')) lb.classList.remove('open');
      }
    });
  });
})();
