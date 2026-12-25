(() => {
  const SESSION_KEY = 'aself_session_id';
  const TOKEN_KEY = 'aself_user_token';
  const USER_KEY = 'aself_user_info';
  const ADMIN_TOKEN_KEY = 'aself_admin_token';

  function getSessionId() {
    let sid = localStorage.getItem(SESSION_KEY);
    if (!sid) {
      sid = (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);
      localStorage.setItem(SESSION_KEY, sid);
    }
    return sid;
  }

  function getToken() {
    return localStorage.getItem(TOKEN_KEY) || '';
  }

  function getUser() {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function setAuth(token, user) {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  function clearAuth() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }

  function getAdminToken() {
    return localStorage.getItem(ADMIN_TOKEN_KEY) || '';
  }

  function setAdminToken(token) {
    if (token) localStorage.setItem(ADMIN_TOKEN_KEY, token);
  }

  function clearAdminToken() {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
  }

  async function apiFetch(url, options = {}) {
    const headers = new Headers(options.headers || {});
    headers.set('x-session-id', getSessionId());

    const isAdminRoute = url.startsWith('/api/admin') || url.startsWith('/api/auth/admin');
    const token = isAdminRoute ? getAdminToken() : getToken();
    if (token && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${token}`);
    }

    if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }

    const res = await fetch(url, {
      ...options,
      headers,
      credentials: 'include'
    });

    let data = {};
    const text = await res.text();
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = { error: text || 'Unexpected response' };
    }

    if (!res.ok) {
      const err = new Error(data.error || `Request failed (${res.status})`);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  function formatMoney(amount) {
    return `$${Number(amount || 0).toFixed(2)}`;
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function showToast(message, type = 'success') {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = `toast-item toast-${type}`;
    toast.innerHTML = `
      <span>${escapeHtml(message)}</span>
      <button type="button" aria-label="Dismiss" class="opacity-70 hover:opacity-100 text-xs uppercase tracking-wider">Close</button>
    `;
    toast.querySelector('button').addEventListener('click', () => toast.remove());
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.25s ease';
      setTimeout(() => toast.remove(), 260);
    }, 3600);
  }

  async function refreshCartBadge() {
    try {
      const data = await apiFetch('/api/cart');
      document.querySelectorAll('[data-cart-count]').forEach((el) => {
        el.textContent = String(data.item_count || 0);
        el.classList.toggle('hidden', !data.item_count);
      });
      return data;
    } catch {
      return null;
    }
  }

  function initDialogFallbacks() {
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const outside = (e, dialog) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
        if (dialog.dataset.fallbackBound) continue;
        dialog.dataset.fallbackBound = '1';
        let pressedOutside = false;
        dialog.addEventListener('pointerdown', (e) => {
          pressedOutside = outside(e, dialog);
        });
        dialog.addEventListener('pointerup', (e) => {
          if (pressedOutside && outside(e, dialog)) dialog.close();
        });
      }
    }
  }

  function getBrandLogoHtml(light = false) {
    const bg = light ? '#FAF8F5' : '#111111';
    const strokeMain = light ? '#111111' : '#FAF8F5';
    const accent = '#D6C7B2';
    const subColor = light ? 'text-[#D6C7B2]' : 'text-[#6F6A63]';
    return `
      <svg class="brand-emblem" viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <rect width="64" height="64" rx="14" fill="${bg}"/>
        <rect x="6" y="6" width="52" height="52" rx="10" stroke="${accent}" stroke-width="1.5" stroke-opacity="0.55"/>
        <path d="M21 44L31 18L41 44" stroke="${strokeMain}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M24.5 36H37.5" stroke="${accent}" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M46 24.5C43.8 21.8 40.5 20 36.8 20" stroke="${accent}" stroke-width="2" stroke-linecap="round" stroke-dasharray="2.5 2.5"/>
        <circle cx="31" cy="14" r="1.8" fill="${accent}"/>
      </svg>
      <span class="brand-text-group">
        <span class="brand-text-row">
          <span class="brand-wordmark-main">Aself</span>
          <span class="brand-wordmark-slash">/</span>
          <span class="brand-wordmark-sub">Craft</span>
        </span>
        <span class="brand-tagline-micro ${subColor}">Custom Atelier</span>
      </span>
    `;
  }

  function ensureFavicon() {
    if (!document.querySelector('link[rel="icon"]')) {
      const link = document.createElement('link');
      link.rel = 'icon';
      link.type = 'image/svg+xml';
      link.href = '/images/logo.svg';
      document.head.appendChild(link);
    }
  }

  function renderNavbar(activePage = '') {
    ensureFavicon();
    const header = document.getElementById('site-header');
    if (!header) return;

    const user = getUser();
    const navLinks = [
      { href: '/', label: 'Home', key: 'home' },
      { href: '/shop', label: 'Shop', key: 'shop' },
      { href: '/customize', label: 'Customize', key: 'customize' },
      { href: '/about', label: 'About Us', key: 'about' },
      { href: '/contact', label: 'Contact', key: 'contact' }
    ];

    header.innerHTML = `
      <div class="bg-[#111111] text-[#EAE3D5] text-xs py-2 px-4 text-center tracking-widest uppercase">
        Create Your Style. Wear Your Identity. &nbsp;•&nbsp; Free Shipping Over $75
      </div>
      <nav class="bg-[#FAF8F5]/95 backdrop-blur-md border-b border-[#E5DFD5] sticky top-0 z-40">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <a href="/" class="brand-wordmark" aria-label="Aself-Craft Home">
            ${getBrandLogoHtml(false)}
          </a>

          <div class="hidden md:flex items-center gap-8">
            ${navLinks.map((l) => `
              <a href="${l.href}" class="text-sm font-medium transition-colors ${
                activePage === l.key
                  ? 'text-[#111111] border-b-2 border-[#111111] pb-0.5'
                  : 'text-[#6F6A63] hover:text-[#111111]'
              }">${l.label}</a>
            `).join('')}
          </div>

          <div class="flex items-center gap-3">
            ${user ? `
              <a href="/profile" class="hidden sm:inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider px-3.5 py-2 rounded-full border border-[#D6C7B2] hover:bg-[#EAE3D5] transition">
                <span>${escapeHtml(user.name.split(' ')[0])}</span>
              </a>
            ` : `
              <a href="/login" class="hidden sm:inline-block text-sm font-medium text-[#6F6A63] hover:text-[#111111] px-2 py-1">Login</a>
              <a href="/register" class="hidden sm:inline-block text-xs font-semibold uppercase tracking-wider bg-[#111111] text-[#FAF8F5] px-4 py-2 rounded-full hover:bg-[#2B2B2B] transition">Register</a>
            `}

            <a href="/cart" class="relative inline-flex items-center gap-1.5 px-3 py-2 rounded-full border border-[#E5DFD5] bg-white hover:border-[#111111] transition" aria-label="Shopping Cart">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"/>
              </svg>
              <span class="text-xs font-semibold">Bag</span>
              <span data-cart-count class="hidden inline-flex items-center justify-center min-w-[1.15rem] h-[1.15rem] px-1 text-[10px] font-bold bg-[#111111] text-white rounded-full">0</span>
            </a>

            <button id="mobile-menu-btn" type="button" class="md:hidden p-2 rounded-lg border border-[#E5DFD5] bg-white" aria-label="Open menu">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h16"/>
              </svg>
            </button>
          </div>
        </div>

        <div id="mobile-menu" class="hidden md:hidden border-t border-[#E5DFD5] bg-[#FAF8F5] px-4 py-4 space-y-3">
          ${navLinks.map((l) => `
            <a href="${l.href}" class="block text-sm font-medium py-1.5 ${activePage === l.key ? 'text-[#111111] font-semibold' : 'text-[#6F6A63]'}">${l.label}</a>
          `).join('')}
          <div class="pt-2 border-t border-[#E5DFD5] flex gap-3">
            ${user ? `
              <a href="/profile" class="flex-1 text-center text-xs font-semibold uppercase tracking-wider py-2.5 rounded-full bg-[#111111] text-white">My Profile</a>
            ` : `
              <a href="/login" class="flex-1 text-center text-xs font-semibold uppercase tracking-wider py-2.5 rounded-full border border-[#111111]">Login</a>
              <a href="/register" class="flex-1 text-center text-xs font-semibold uppercase tracking-wider py-2.5 rounded-full bg-[#111111] text-white">Register</a>
            `}
          </div>
        </div>
      </nav>
    `;

    const btn = document.getElementById('mobile-menu-btn');
    const menu = document.getElementById('mobile-menu');
    if (btn && menu) {
      btn.addEventListener('click', () => menu.classList.toggle('hidden'));
    }
    refreshCartBadge();
  }

  function renderFooter() {
    const footer = document.getElementById('site-footer');
    if (!footer) return;

    footer.innerHTML = `
      <footer class="bg-[#111111] text-[#EAE3D5] mt-20">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid grid-cols-1 md:grid-cols-4 gap-10">
          <div class="md:col-span-1">
            <a href="/" class="brand-wordmark text-white" aria-label="Aself-Craft Home">
              ${getBrandLogoHtml(true)}
            </a>
            <p class="mt-4 text-sm text-[#D6C7B2] leading-relaxed">
              Create Your Style. Wear Your Identity. Architectural heavyweight cotton tees &amp; precision custom printing.
            </p>
          </div>

          <div>
            <h3 class="text-xs font-semibold uppercase tracking-widest text-white mb-4">Explore</h3>
            <ul class="space-y-2.5 text-sm text-[#D6C7B2]">
              <li><a href="/shop" class="hover:text-white transition">Shop Collection</a></li>
              <li><a href="/customize" class="hover:text-white transition">Customization Studio</a></li>
              <li><a href="/about" class="hover:text-white transition">About Us</a></li>
              <li><a href="/contact" class="hover:text-white transition">Contact Studio</a></li>
            </ul>
          </div>

          <div>
            <h3 class="text-xs font-semibold uppercase tracking-widest text-white mb-4">Customer Care</h3>
            <ul class="space-y-2.5 text-sm text-[#D6C7B2]">
              <li><a href="/profile" class="hover:text-white transition">My Account &amp; Orders</a></li>
              <li><a href="/cart" class="hover:text-white transition">Shopping Bag</a></li>
              <li><a href="/privacy" class="hover:text-white transition">Privacy Policy</a></li>
              <li><a href="/terms" class="hover:text-white transition">Terms &amp; Conditions</a></li>
            </ul>
          </div>

          <div>
            <h3 class="text-xs font-semibold uppercase tracking-widest text-white mb-4">Studio &amp; Admin</h3>
            <p class="text-sm text-[#D6C7B2] mb-3">
              742 Mercer Street, New York<br/>studio@aselfcraft.com
            </p>
            <a href="/admin" class="inline-block text-xs uppercase tracking-wider border border-[#D6C7B2]/40 px-3.5 py-2 rounded-full hover:bg-white hover:text-[#111111] transition">
              Admin Dashboard
            </a>
          </div>
        </div>
        <div class="border-t border-white/10 py-6 px-4 text-center text-xs text-[#D6C7B2]/80">
          &copy; ${new Date().getFullYear()} Aself-Craft. All rights reserved. Create Your Style. Wear Your Identity.
        </div>
      </footer>
    `;
  }

  window.AselfApp = {
    apiFetch,
    formatMoney,
    escapeHtml,
    showToast,
    refreshCartBadge,
    renderNavbar,
    renderFooter,
    getUser,
    getToken,
    setAuth,
    clearAuth,
    getAdminToken,
    setAdminToken,
    clearAdminToken,
    initDialogFallbacks
  };
})();
