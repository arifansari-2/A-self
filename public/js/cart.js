document.addEventListener('DOMContentLoaded', async () => {
  const { apiFetch, formatMoney, escapeHtml, showToast, refreshCartBadge, renderNavbar, renderFooter } = window.AselfApp;

  renderNavbar('cart');
  renderFooter();

  async function loadCart() {
    const container = document.getElementById('cart-container');
    try {
      const data = await apiFetch('/api/cart');
      await refreshCartBadge();

      if (!data.items || data.items.length === 0) {
        container.innerHTML = `
          <div class="bg-white rounded-3xl border border-[#E5DFD5] p-12 sm:p-16 text-center max-w-2xl mx-auto">
            <div class="w-16 h-16 rounded-full bg-[#EAE3D5] mx-auto flex items-center justify-center mb-5">
              <svg class="w-7 h-7 text-[#111111]" fill="none" stroke="currentColor" stroke-width="1.6" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"/>
              </svg>
            </div>
            <h2 class="font-serif-display text-3xl font-semibold mb-2">Your Bag is Empty</h2>
            <p class="text-sm text-[#6F6A63] mb-8">Explore our curated T-shirt collections or craft your own one-of-one design in the studio.</p>
            <div class="flex flex-wrap justify-center gap-4">
              <a href="/shop" class="px-7 py-3 rounded-full bg-[#111111] text-white text-xs font-semibold uppercase tracking-wider hover:bg-[#2B2B2B] transition">Shop Collection</a>
              <a href="/customize" class="px-7 py-3 rounded-full border border-[#111111] text-xs font-semibold uppercase tracking-wider hover:bg-[#EAE3D5] transition">Customize T-Shirt</a>
            </div>
          </div>
        `;
        return;
      }

      container.innerHTML = `
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div class="lg:col-span-8 space-y-4">
            ${data.items.map((item) => `
              <article class="bg-white rounded-2xl border border-[#E5DFD5] p-4 sm:p-6 flex flex-col sm:flex-row gap-5 items-start sm:items-center">
                <div class="flex gap-2 shrink-0">
                  <img src="${escapeHtml(item.image_url)}" alt="${escapeHtml(item.name)}" class="w-24 h-28 object-cover rounded-xl bg-[#EAE3D5] border border-[#E5DFD5]" />
                  ${item.custom_back_preview ? `<img src="${escapeHtml(item.custom_back_preview)}" alt="Back Preview" class="w-24 h-28 object-cover rounded-xl bg-[#EAE3D5] border border-[#E5DFD5]" />` : ''}
                </div>

                <div class="flex-1 min-w-0 space-y-1.5">
                  <div class="flex items-center gap-2">
                    <h3 class="font-semibold text-base truncate">${escapeHtml(item.name)}</h3>
                    ${item.is_custom ? `<span class="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#EAE3D5] text-[#111111]">Custom Studio</span>` : ''}
                  </div>
                  <div class="flex flex-wrap items-center gap-3 text-xs text-[#6F6A63]">
                    <span>Size: <strong class="text-[#111111]">${escapeHtml(item.size)}</strong></span>
                    <span class="inline-flex items-center gap-1.5">Color:
                      <span class="w-3.5 h-3.5 rounded-full border border-[#D6C7B2] inline-block" style="background-color: ${escapeHtml(item.color)}"></span>
                    </span>
                    <span>Unit: ${formatMoney(item.unit_price)}</span>
                  </div>
                </div>

                <div class="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
                  <div class="inline-flex items-center border border-[#E5DFD5] rounded-full bg-[#FAF8F5]">
                    <button type="button" data-qty-dec="${item.id}" data-qty="${item.quantity}" class="px-3 py-1.5 text-sm font-semibold hover:bg-[#EAE3D5] rounded-l-full">&minus;</button>
                    <span class="px-3 text-xs font-semibold">${item.quantity}</span>
                    <button type="button" data-qty-inc="${item.id}" data-qty="${item.quantity}" class="px-3 py-1.5 text-sm font-semibold hover:bg-[#EAE3D5] rounded-r-full">+</button>
                  </div>

                  <p class="font-semibold text-sm w-20 text-right">${formatMoney(item.line_total)}</p>

                  <button type="button" data-remove="${item.id}" class="text-xs text-red-700 hover:underline font-medium">Remove</button>
                </div>
              </article>
            `).join('')}
          </div>

          <aside class="lg:col-span-4 bg-white rounded-2xl border border-[#E5DFD5] p-6 space-y-5 sticky top-24">
            <h2 class="font-serif-display text-2xl font-semibold">Order Summary</h2>
            <div class="space-y-3 text-sm border-b border-[#E5DFD5] pb-4">
              <div class="flex justify-between">
                <span class="text-[#6F6A63]">Subtotal</span>
                <span class="font-medium">${formatMoney(data.subtotal)}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-[#6F6A63]">Shipping</span>
                <span class="font-medium">${data.shipping_fee === 0 ? 'Free' : formatMoney(data.shipping_fee)}</span>
              </div>
              ${data.subtotal > 0 && data.subtotal < 75 ? `<p class="text-[11px] text-[#6F6A63]">Add ${formatMoney(75 - data.subtotal)} more for complimentary shipping.</p>` : ''}
            </div>
            <div class="flex justify-between text-base font-semibold">
              <span>Total</span>
              <span>${formatMoney(data.total)}</span>
            </div>
            <a href="/checkout" class="block w-full text-center py-3.5 rounded-full bg-[#111111] text-white text-xs font-semibold uppercase tracking-wider hover:bg-[#2B2B2B] transition">
              Proceed to Checkout
            </a>
          </aside>
        </div>
      `;

      bindCartEvents();
    } catch (err) {
      container.innerHTML = `<p class="text-sm text-red-700">${escapeHtml(err.message)}</p>`;
    }
  }

  function bindCartEvents() {
    document.querySelectorAll('[data-qty-dec]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = Number(btn.dataset.qtyDec);
        const qty = Number(btn.dataset.qty) - 1;
        await apiFetch(`/api/cart/${id}`, { method: 'PUT', body: JSON.stringify({ quantity: qty }) });
        await loadCart();
      });
    });

    document.querySelectorAll('[data-qty-inc]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = Number(btn.dataset.qtyInc);
        const qty = Number(btn.dataset.qty) + 1;
        await apiFetch(`/api/cart/${id}`, { method: 'PUT', body: JSON.stringify({ quantity: qty }) });
        await loadCart();
      });
    });

    document.querySelectorAll('[data-remove]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = Number(btn.dataset.remove);
        await apiFetch(`/api/cart/${id}`, { method: 'DELETE' });
        showToast('Item removed from bag.');
        await loadCart();
      });
    });
  }

  await loadCart();
});
