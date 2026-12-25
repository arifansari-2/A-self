document.addEventListener('DOMContentLoaded', async () => {
  const { apiFetch, formatMoney, escapeHtml, showToast, refreshCartBadge, renderNavbar, renderFooter } = window.AselfApp;

  renderNavbar('home');
  renderFooter();

  function productCardHtml(p) {
    return `
      <article class="product-card group bg-white rounded-2xl border border-[#E5DFD5] overflow-hidden flex flex-col justify-between transition hover:shadow-xl">
        <a href="/shop?product=${encodeURIComponent(p.slug)}" class="block relative aspect-[4/5] overflow-hidden bg-[#EAE3D5]">
          <img src="${escapeHtml(p.image_url)}" alt="${escapeHtml(p.name)}" class="product-card-img w-full h-full object-cover" loading="lazy" />
          ${p.compare_at_price ? `<span class="absolute top-3 left-3 bg-[#111111] text-white text-[10px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full">Sale</span>` : ''}
        </a>
        <div class="p-5 flex-1 flex flex-col justify-between space-y-3">
          <div>
            <p class="text-[11px] uppercase tracking-widest text-[#6F6A63]">${escapeHtml(p.category_name || 'Collection')}</p>
            <h3 class="font-medium text-base text-[#111111] mt-1 line-clamp-1">${escapeHtml(p.name)}</h3>
            <div class="flex items-center gap-2 mt-1.5">
              <span class="font-semibold text-sm">${formatMoney(p.price)}</span>
              ${p.compare_at_price ? `<span class="text-xs text-[#6F6A63] line-through">${formatMoney(p.compare_at_price)}</span>` : ''}
            </div>
          </div>
          <div class="flex items-center gap-2 pt-2">
            <button
              type="button"
              data-quick-add="${p.id}"
              data-color="${escapeHtml(p.available_colors?.[0] || '#111111')}"
              data-size="${escapeHtml(p.available_sizes?.[1] || p.available_sizes?.[0] || 'L')}"
              class="flex-1 py-2.5 px-3 rounded-full bg-[#111111] text-white text-xs font-semibold uppercase tracking-wider hover:bg-[#2B2B2B] transition"
            >
              Add to Bag
            </button>
            <a href="/shop?product=${encodeURIComponent(p.slug)}" class="py-2.5 px-3.5 rounded-full border border-[#D6C7B2] text-xs font-semibold hover:bg-[#EAE3D5] transition">
              View
            </a>
          </div>
        </div>
      </article>
    `;
  }

  async function loadHomeProducts() {
    try {
      const [featData, bestData] = await Promise.all([
        apiFetch('/api/products?featured=true'),
        apiFetch('/api/products?bestseller=true')
      ]);

      const featGrid = document.getElementById('featured-grid');
      const bestGrid = document.getElementById('bestsellers-grid');

      featGrid.innerHTML = (featData.products || []).slice(0, 4).map(productCardHtml).join('') || '<p class="col-span-full text-center text-sm text-[#6F6A63]">No featured products yet.</p>';
      bestGrid.innerHTML = (bestData.products || []).slice(0, 4).map(productCardHtml).join('') || '<p class="col-span-full text-center text-sm text-[#6F6A63]">No bestsellers yet.</p>';

      document.querySelectorAll('[data-quick-add]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const productId = Number(btn.dataset.quickAdd);
          const color = btn.dataset.color;
          const size = btn.dataset.size;
          btn.disabled = true;
          try {
            await apiFetch('/api/cart/add', {
              method: 'POST',
              body: JSON.stringify({ product_id: productId, quantity: 1, size, color })
            });
            await refreshCartBadge();
            showToast('Added to your shopping bag!');
          } catch (err) {
            showToast(err.message, 'error');
          } finally {
            btn.disabled = false;
          }
        });
      });
    } catch (err) {
      showToast('Failed to load collection: ' + err.message, 'error');
    }
  }

  const newsletterForm = document.getElementById('newsletter-form');
  if (newsletterForm) {
    newsletterForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const emailInput = document.getElementById('newsletter-email');
      try {
        const res = await apiFetch('/api/newsletter', {
          method: 'POST',
          body: JSON.stringify({ email: emailInput.value.trim() })
        });
        showToast(res.message);
        emailInput.value = '';
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  }

  await loadHomeProducts();
});
