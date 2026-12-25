document.addEventListener('DOMContentLoaded', async () => {
  const { apiFetch, formatMoney, escapeHtml, showToast, refreshCartBadge, renderNavbar, renderFooter, getUser } = window.AselfApp;

  renderNavbar('checkout');
  renderFooter();

  const root = document.getElementById('checkout-root');
  const user = getUser();

  try {
    const cart = await apiFetch('/api/cart');
    if (!cart.items || cart.items.length === 0) {
      root.innerHTML = `
        <div class="bg-white rounded-3xl border border-[#E5DFD5] p-12 text-center max-w-xl mx-auto">
          <h2 class="font-serif-display text-3xl font-semibold mb-2">Nothing to Checkout</h2>
          <p class="text-sm text-[#6F6A63] mb-6">Your shopping bag is currently empty.</p>
          <a href="/shop" class="inline-block px-7 py-3 rounded-full bg-[#111111] text-white text-xs font-semibold uppercase tracking-wider">Browse Collection</a>
        </div>
      `;
      return;
    }

    root.innerHTML = `
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <form id="checkout-form" class="lg:col-span-7 bg-white rounded-3xl border border-[#E5DFD5] p-6 sm:p-8 space-y-6">
          <h2 class="font-serif-display text-2xl font-semibold">Shipping Details</h2>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label for="c-name" class="block text-xs font-semibold uppercase tracking-wider mb-1.5">Full Name</label>
              <input type="text" id="c-name" required minlength="2" value="${escapeHtml(user?.name || '')}" placeholder="Alex Mercer" class="w-full px-4 py-3 rounded-xl bg-[#FAF8F5] border border-[#E5DFD5] text-sm" />
            </div>
            <div>
              <label for="c-email" class="block text-xs font-semibold uppercase tracking-wider mb-1.5">Email Address</label>
              <input type="email" id="c-email" required value="${escapeHtml(user?.email || '')}" placeholder="alex@example.com" class="w-full px-4 py-3 rounded-xl bg-[#FAF8F5] border border-[#E5DFD5] text-sm" />
            </div>
          </div>

          <div>
            <label for="c-phone" class="block text-xs font-semibold uppercase tracking-wider mb-1.5">Phone Number</label>
            <input type="tel" id="c-phone" required minlength="7" value="${escapeHtml(user?.phone || '')}" placeholder="+1 (555) 234-8910" class="w-full px-4 py-3 rounded-xl bg-[#FAF8F5] border border-[#E5DFD5] text-sm" />
          </div>

          <div>
            <label for="c-address" class="block text-xs font-semibold uppercase tracking-wider mb-1.5">Shipping Address</label>
            <textarea id="c-address" required minlength="10" rows="3" placeholder="Street, Apartment, City, State, Postal Code" class="w-full px-4 py-3 rounded-xl bg-[#FAF8F5] border border-[#E5DFD5] text-sm">${escapeHtml(user?.address || '')}</textarea>
          </div>

          <div>
            <label for="c-notes" class="block text-xs font-semibold uppercase tracking-wider mb-1.5">Delivery Notes (Optional)</label>
            <input type="text" id="c-notes" placeholder="Leave at front desk, gift note, etc." class="w-full px-4 py-3 rounded-xl bg-[#FAF8F5] border border-[#E5DFD5] text-sm" />
          </div>

          <div class="pt-4 border-t border-[#E5DFD5] space-y-3">
            <h3 class="font-serif-display text-xl font-semibold">Payment Method</h3>
            <label class="flex items-start gap-3 p-4 rounded-2xl border-2 border-[#111111] bg-[#FAF8F5] cursor-pointer">
              <input type="radio" name="payment_method" value="COD" checked class="mt-1 accent-[#111111]" />
              <div>
                <p class="text-sm font-semibold">Cash on Delivery (COD)</p>
                <p class="text-xs text-[#6F6A63]">Pay with cash or UPI/card upon doorstep delivery.</p>
              </div>
            </label>
            <label class="flex items-start gap-3 p-4 rounded-2xl border border-[#E5DFD5] bg-white opacity-75 cursor-not-allowed">
              <input type="radio" name="payment_method" value="STRIPE_READY" disabled class="mt-1" />
              <div>
                <p class="text-sm font-semibold">Online Card / Stripe Gateway (Coming Soon)</p>
                <p class="text-xs text-[#6F6A63]">Payment-ready architecture enabled for future Stripe / Razorpay integration.</p>
              </div>
            </label>
          </div>

          <button type="submit" id="place-order-btn" class="w-full py-4 rounded-full bg-[#111111] text-white text-xs font-semibold uppercase tracking-wider hover:bg-[#2B2B2B] transition">
            Place Order &mdash; ${formatMoney(cart.total)}
          </button>
        </form>

        <aside class="lg:col-span-5 bg-white rounded-3xl border border-[#E5DFD5] p-6 sm:p-8 space-y-5 sticky top-24">
          <h2 class="font-serif-display text-2xl font-semibold">Order Summary (${cart.item_count} items)</h2>
          <div class="space-y-4 max-h-80 overflow-y-auto pr-1">
            ${cart.items.map((item) => `
              <div class="flex items-center gap-3">
                <img src="${escapeHtml(item.image_url)}" alt="${escapeHtml(item.name)}" class="w-16 h-20 object-cover rounded-xl bg-[#EAE3D5] border border-[#E5DFD5]" />
                <div class="flex-1 min-w-0">
                  <p class="text-sm font-semibold truncate">${escapeHtml(item.name)}</p>
                  <p class="text-xs text-[#6F6A63]">Size ${escapeHtml(item.size)} &bull; Qty ${item.quantity}</p>
                </div>
                <p class="text-sm font-semibold">${formatMoney(item.line_total)}</p>
              </div>
            `).join('')}
          </div>

          <div class="border-t border-[#E5DFD5] pt-4 space-y-2 text-sm">
            <div class="flex justify-between">
              <span class="text-[#6F6A63]">Subtotal</span>
              <span>${formatMoney(cart.subtotal)}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-[#6F6A63]">Shipping</span>
              <span>${cart.shipping_fee === 0 ? 'Free' : formatMoney(cart.shipping_fee)}</span>
            </div>
            <div class="flex justify-between text-base font-semibold pt-2 border-t border-[#E5DFD5]">
              <span>Total</span>
              <span>${formatMoney(cart.total)}</span>
            </div>
          </div>
        </aside>
      </div>
    `;

    document.getElementById('checkout-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('place-order-btn');
      btn.disabled = true;
      btn.textContent = 'Processing Order...';

      try {
        const res = await apiFetch('/api/orders', {
          method: 'POST',
          body: JSON.stringify({
            customer_name: document.getElementById('c-name').value.trim(),
            customer_email: document.getElementById('c-email').value.trim(),
            customer_phone: document.getElementById('c-phone').value.trim(),
            shipping_address: document.getElementById('c-address').value.trim(),
            notes: document.getElementById('c-notes').value.trim(),
            payment_method: 'COD'
          })
        });

        await refreshCartBadge();
        showToast('Order placed successfully!');

        const ord = res.order;
        root.innerHTML = `
          <div class="bg-white rounded-3xl border border-[#E5DFD5] p-8 sm:p-12 max-w-2xl mx-auto text-center space-y-5">
            <span class="inline-block px-4 py-1.5 rounded-full bg-[#EAE3D5] text-xs font-semibold uppercase tracking-widest">Order Confirmed</span>
            <h2 class="font-serif-display text-4xl font-semibold">Thank You, ${escapeHtml(ord.customer_name)}</h2>
            <p class="text-sm text-[#6F6A63]">Your order <strong class="text-[#111111]">${escapeHtml(ord.order_number)}</strong> has been received and is now <strong class="text-[#111111]">${escapeHtml(ord.status)}</strong>.</p>
            <div class="bg-[#FAF8F5] rounded-2xl border border-[#E5DFD5] p-5 text-left text-sm space-y-2">
              <div class="flex justify-between"><span class="text-[#6F6A63]">Payment</span><span class="font-medium">${escapeHtml(ord.payment_status)}</span></div>
              <div class="flex justify-between"><span class="text-[#6F6A63]">Total</span><span class="font-semibold">${formatMoney(ord.total_price)}</span></div>
              <div class="flex justify-between"><span class="text-[#6F6A63]">Ship To</span><span class="font-medium text-right max-w-xs">${escapeHtml(ord.shipping_address)}</span></div>
            </div>
            <div class="flex flex-wrap justify-center gap-4 pt-3">
              <a href="/shop" class="px-7 py-3 rounded-full bg-[#111111] text-white text-xs font-semibold uppercase tracking-wider">Continue Shopping</a>
              ${user ? `<a href="/profile" class="px-7 py-3 rounded-full border border-[#111111] text-xs font-semibold uppercase tracking-wider">View Order History</a>` : ''}
            </div>
          </div>
        `;
      } catch (err) {
        showToast(err.message, 'error');
        btn.disabled = false;
        btn.textContent = `Place Order — ${formatMoney(cart.total)}`;
      }
    });
  } catch (err) {
    root.innerHTML = `<p class="text-sm text-red-700">${escapeHtml(err.message)}</p>`;
  }
});
