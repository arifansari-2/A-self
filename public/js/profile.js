document.addEventListener('DOMContentLoaded', async () => {
  const { apiFetch, formatMoney, escapeHtml, showToast, renderNavbar, renderFooter, getUser, setAuth, clearAuth, getToken } = window.AselfApp;

  renderNavbar('profile');
  renderFooter();

  if (!getUser() && !getToken()) {
    window.location.href = '/login';
    return;
  }

  document.getElementById('logout-btn').addEventListener('click', async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {}
    clearAuth();
    showToast('Signed out.');
    window.location.href = '/';
  });

  try {
    const meData = await apiFetch('/api/auth/me');
    const u = meData.user;
    setAuth(getToken(), u);
    document.getElementById('p-name').value = u.name || '';
    document.getElementById('p-email').value = u.email || '';
    document.getElementById('p-phone').value = u.phone || '';
    document.getElementById('p-address').value = u.address || '';
  } catch {
    clearAuth();
    window.location.href = '/login';
    return;
  }

  document.getElementById('profile-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/api/auth/me', {
        method: 'PUT',
        body: JSON.stringify({
          name: document.getElementById('p-name').value.trim(),
          phone: document.getElementById('p-phone').value.trim(),
          address: document.getElementById('p-address').value.trim()
        })
      });
      setAuth(getToken(), res.user);
      showToast(res.message);
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  // Load Orders
  const ordersList = document.getElementById('orders-list');
  try {
    const ordData = await apiFetch('/api/orders/my');
    const orders = ordData.orders || [];
    if (orders.length === 0) {
      ordersList.innerHTML = `<p class="text-sm text-[#6F6A63]">You haven't placed any orders yet. <a href="/shop" class="underline text-[#111111] font-semibold">Start shopping</a></p>`;
    } else {
      ordersList.innerHTML = orders.map((o) => `
        <div class="p-5 rounded-2xl bg-[#FAF8F5] border border-[#E5DFD5] space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span class="font-semibold text-sm">${escapeHtml(o.order_number)}</span>
              <span class="text-xs text-[#6F6A63] ml-2">${new Date(o.created_at).toLocaleDateString()}</span>
            </div>
            <div class="flex items-center gap-3">
              <span class="px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-[#EAE3D5] text-[#111111]">${escapeHtml(o.status)}</span>
              <span class="font-semibold text-sm">${formatMoney(o.total_price)}</span>
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#E5DFD5]">
            ${(o.items || []).map((it) => `
              <div class="flex items-center gap-3">
                <img src="${escapeHtml(it.custom_preview_front || it.item_image)}" alt="${escapeHtml(it.item_name)}" class="w-12 h-14 object-cover rounded-lg border border-[#E5DFD5] bg-white" />
                <div class="text-xs">
                  <p class="font-semibold">${escapeHtml(it.item_name)}</p>
                  <p class="text-[#6F6A63]">Size ${escapeHtml(it.size)} &times; ${it.quantity}</p>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `).join('');
    }
  } catch (err) {
    ordersList.innerHTML = `<p class="text-sm text-red-700">${escapeHtml(err.message)}</p>`;
  }

  // Load Wishlist
  const wishGrid = document.getElementById('wishlist-grid');
  async function loadWishlist() {
    try {
      const wData = await apiFetch('/api/wishlist');
      const items = wData.items || [];
      if (items.length === 0) {
        wishGrid.innerHTML = `<p class="text-sm text-[#6F6A63] col-span-full">No saved items yet.</p>`;
        return;
      }
      wishGrid.innerHTML = items.map((p) => `
        <div class="flex items-center gap-4 p-3 rounded-2xl bg-[#FAF8F5] border border-[#E5DFD5]">
          <img src="${escapeHtml(p.image_url)}" alt="${escapeHtml(p.name)}" class="w-16 h-20 object-cover rounded-xl" />
          <div class="flex-1 min-w-0">
            <a href="/shop?product=${encodeURIComponent(p.slug)}" class="font-semibold text-sm hover:underline block truncate">${escapeHtml(p.name)}</a>
            <p class="text-xs text-[#6F6A63] mt-0.5">${formatMoney(p.price)}</p>
            <button type="button" data-remove-wish="${p.id}" class="text-[11px] text-red-700 hover:underline mt-2">Remove</button>
          </div>
        </div>
      `).join('');

      wishGrid.querySelectorAll('[data-remove-wish]').forEach((b) => {
        b.addEventListener('click', async () => {
          await apiFetch('/api/wishlist/toggle', {
            method: 'POST',
            body: JSON.stringify({ product_id: Number(b.dataset.removeWish) })
          });
          showToast('Removed from wishlist.');
          loadWishlist();
        });
      });
    } catch (err) {
      wishGrid.innerHTML = `<p class="text-sm text-red-700 col-span-full">${escapeHtml(err.message)}</p>`;
    }
  }
  await loadWishlist();
});
