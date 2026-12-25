document.addEventListener('DOMContentLoaded', async () => {
  const { apiFetch, formatMoney, escapeHtml, showToast, refreshCartBadge, renderNavbar, renderFooter, getUser, initDialogFallbacks } = window.AselfApp;

  renderNavbar('shop');
  renderFooter();
  initDialogFallbacks();

  const state = {
    category: 'all',
    search: '',
    sort: 'newest',
    products: [],
    wishlistIds: new Set()
  };

  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get('category')) state.category = urlParams.get('category');
  if (urlParams.get('sort')) {
    state.sort = urlParams.get('sort');
    document.getElementById('shop-sort').value = state.sort;
  }

  async function loadWishlist() {
    if (!getUser()) return;
    try {
      const data = await apiFetch('/api/wishlist');
      state.wishlistIds = new Set((data.items || []).map((i) => i.id));
    } catch {
      // Ignore if token expired
    }
  }

  async function loadCategories() {
    try {
      const data = await apiFetch('/api/categories');
      const container = document.getElementById('category-filters');
      const pills = [
        `<button type="button" data-cat="all" class="cat-pill px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-wider transition">All Categories</button>`,
        ...(data.categories || []).map((c) => `
          <button type="button" data-cat="${escapeHtml(c.slug)}" class="cat-pill px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-wider transition">
            ${escapeHtml(c.name)}
          </button>
        `)
      ];
      container.innerHTML = pills.join('');
      updateCategoryPills();

      container.querySelectorAll('.cat-pill').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.category = btn.dataset.cat;
          updateCategoryPills();
          loadProducts();
        });
      });
    } catch (err) {
      showToast('Could not load categories', 'error');
    }
  }

  function updateCategoryPills() {
    document.querySelectorAll('.cat-pill').forEach((btn) => {
      const active = btn.dataset.cat === state.category;
      btn.className = `cat-pill px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-wider transition ${
        active
          ? 'bg-[#111111] text-white'
          : 'bg-white border border-[#E5DFD5] text-[#6F6A63] hover:border-[#111111] hover:text-[#111111]'
      }`;
    });
  }

  async function loadProducts() {
    const grid = document.getElementById('shop-grid');
    grid.innerHTML = `<div class="col-span-full flex justify-center py-16"><div class="spinner"></div></div>`;

    try {
      const qs = new URLSearchParams();
      if (state.category !== 'all') qs.set('category', state.category);
      if (state.search) qs.set('search', state.search);
      if (state.sort) qs.set('sort', state.sort);

      const data = await apiFetch(`/api/products?${qs.toString()}`);
      state.products = data.products || [];
      renderProducts();
    } catch (err) {
      grid.innerHTML = `<p class="col-span-full text-center text-sm text-red-700 py-12">${escapeHtml(err.message)}</p>`;
    }
  }

  function renderProducts() {
    const grid = document.getElementById('shop-grid');
    if (state.products.length === 0) {
      grid.innerHTML = `
        <div class="col-span-full text-center py-16 bg-white rounded-2xl border border-[#E5DFD5]">
          <p class="font-serif-display text-2xl mb-2">No matching T-shirts found</p>
          <p class="text-sm text-[#6F6A63] mb-6">Try clearing your search or selecting another category.</p>
          <button type="button" id="reset-filters-btn" class="px-6 py-2.5 rounded-full bg-[#111111] text-white text-xs font-semibold uppercase tracking-wider">Reset Filters</button>
        </div>
      `;
      document.getElementById('reset-filters-btn').addEventListener('click', () => {
        state.category = 'all';
        state.search = '';
        document.getElementById('shop-search').value = '';
        updateCategoryPills();
        loadProducts();
      });
      return;
    }

    grid.innerHTML = state.products.map((p) => {
      const isSaved = state.wishlistIds.has(p.id);
      const defaultSize = p.available_sizes?.[1] || p.available_sizes?.[0] || 'L';
      const defaultColor = p.available_colors?.[0] || '#111111';

      return `
        <article class="product-card bg-white rounded-2xl border border-[#E5DFD5] overflow-hidden flex flex-col justify-between transition hover:shadow-xl">
          <div class="relative aspect-[4/5] overflow-hidden bg-[#EAE3D5] cursor-pointer" data-open-product="${p.id}">
            <img src="${escapeHtml(p.image_url)}" alt="${escapeHtml(p.name)}" class="product-card-img w-full h-full object-cover" loading="lazy" />
            <button
              type="button"
              data-wishlist="${p.id}"
              aria-label="Save to Wishlist"
              class="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 backdrop-blur flex items-center justify-center shadow hover:scale-105 transition ${isSaved ? 'text-red-600' : 'text-[#111111]'}"
            >
              <svg class="w-4 h-4" fill="${isSaved ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/>
              </svg>
            </button>
            ${p.stock <= 5 ? `<span class="absolute top-3 left-3 bg-[#111111] text-white text-[10px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full">Low Stock</span>` : ''}
          </div>

          <div class="p-5 flex-1 flex flex-col justify-between space-y-4">
            <div>
              <div class="flex items-center justify-between gap-2">
                <p class="text-[11px] uppercase tracking-widest text-[#6F6A63]">${escapeHtml(p.category_name)}</p>
                <span class="text-xs text-[#6F6A63]">&#9733; ${p.rating_avg.toFixed(1)} (${p.review_count})</span>
              </div>
              <h2 class="font-medium text-lg text-[#111111] mt-1 cursor-pointer hover:underline" data-open-product="${p.id}">${escapeHtml(p.name)}</h2>
              <p class="text-xs text-[#6F6A63] mt-1.5 line-clamp-2">${escapeHtml(p.description)}</p>

              <div class="flex items-center justify-between mt-3">
                <div class="flex items-center gap-2">
                  <span class="font-semibold text-base">${formatMoney(p.price)}</span>
                  ${p.compare_at_price ? `<span class="text-xs text-[#6F6A63] line-through">${formatMoney(p.compare_at_price)}</span>` : ''}
                </div>
                <div class="flex items-center gap-1.5" title="Available Colors">
                  ${(p.available_colors || []).map((c, idx) => `
                    <button
                      type="button"
                      data-select-color="${p.id}"
                      data-color-val="${escapeHtml(c)}"
                      class="w-4 h-4 rounded-full border border-[#D6C7B2] ${idx === 0 ? 'ring-2 ring-[#111111] ring-offset-1' : ''}"
                      style="background-color: ${escapeHtml(c)}"
                      aria-label="Color ${escapeHtml(c)}"
                    ></button>
                  `).join('')}
                </div>
              </div>

              <div class="flex items-center gap-1.5 mt-3">
                <span class="text-[11px] text-[#6F6A63] mr-1">Sizes:</span>
                ${(p.available_sizes || []).map((s) => `
                  <button
                    type="button"
                    data-select-size="${p.id}"
                    data-size-val="${escapeHtml(s)}"
                    class="px-2 py-0.5 text-[11px] rounded border ${s === defaultSize ? 'bg-[#111111] text-white border-[#111111]' : 'border-[#E5DFD5] text-[#6F6A63]'}"
                  >${escapeHtml(s)}</button>
                `).join('')}
              </div>
            </div>

            <div class="grid grid-cols-2 gap-2 pt-2 border-t border-[#E5DFD5]">
              <button
                type="button"
                data-add-cart="${p.id}"
                data-chosen-size="${escapeHtml(defaultSize)}"
                data-chosen-color="${escapeHtml(defaultColor)}"
                class="py-2.5 px-3 rounded-full border border-[#111111] text-[#111111] text-xs font-semibold uppercase tracking-wider hover:bg-[#111111] hover:text-white transition"
              >
                Add to Cart
              </button>
              <button
                type="button"
                data-buy-now="${p.id}"
                class="py-2.5 px-3 rounded-full bg-[#111111] text-white text-xs font-semibold uppercase tracking-wider hover:bg-[#2B2B2B] transition"
              >
                Buy Now
              </button>
            </div>
          </div>
        </article>
      `;
    }).join('');

    bindCardEvents();
  }

  function bindCardEvents() {
    document.querySelectorAll('[data-select-size]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pid = btn.dataset.selectSize;
        const sizeVal = btn.dataset.sizeVal;
        document.querySelectorAll(`[data-select-size="${pid}"]`).forEach((b) => {
          const active = b.dataset.sizeVal === sizeVal;
          b.className = `px-2 py-0.5 text-[11px] rounded border ${active ? 'bg-[#111111] text-white border-[#111111]' : 'border-[#E5DFD5] text-[#6F6A63]'}`;
        });
        const addBtn = document.querySelector(`[data-add-cart="${pid}"]`);
        if (addBtn) addBtn.dataset.chosenSize = sizeVal;
      });
    });

    document.querySelectorAll('[data-select-color]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pid = btn.dataset.selectColor;
        const colorVal = btn.dataset.colorVal;
        document.querySelectorAll(`[data-select-color="${pid}"]`).forEach((b) => {
          b.classList.toggle('ring-2', b.dataset.colorVal === colorVal);
          b.classList.toggle('ring-[#111111]', b.dataset.colorVal === colorVal);
          b.classList.toggle('ring-offset-1', b.dataset.colorVal === colorVal);
        });
        const addBtn = document.querySelector(`[data-add-cart="${pid}"]`);
        if (addBtn) addBtn.dataset.chosenColor = colorVal;
      });
    });

    document.querySelectorAll('[data-add-cart]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const pid = Number(btn.dataset.addCart);
        await handleAddToCart(pid, btn.dataset.chosenSize, btn.dataset.chosenColor, false);
      });
    });

    document.querySelectorAll('[data-buy-now]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const pid = Number(btn.dataset.buyNow);
        const addBtn = document.querySelector(`[data-add-cart="${pid}"]`);
        await handleAddToCart(pid, addBtn?.dataset.chosenSize || 'L', addBtn?.dataset.chosenColor || '#111111', true);
      });
    });

    document.querySelectorAll('[data-wishlist]').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        if (!getUser()) {
          showToast('Please sign in to save items to your wishlist.', 'info');
          return;
        }
        const pid = Number(btn.dataset.wishlist);
        try {
          const res = await apiFetch('/api/wishlist/toggle', {
            method: 'POST',
            body: JSON.stringify({ product_id: pid })
          });
          if (res.wishlisted) state.wishlistIds.add(pid);
          else state.wishlistIds.delete(pid);
          renderProducts();
          showToast(res.message);
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });

    document.querySelectorAll('[data-open-product]').forEach((el) => {
      el.addEventListener('click', () => openProductModal(el.dataset.openProduct));
    });
  }

  async function handleAddToCart(productId, size, color, redirectToCheckout) {
    try {
      await apiFetch('/api/cart/add', {
        method: 'POST',
        body: JSON.stringify({ product_id: productId, quantity: 1, size, color })
      });
      await refreshCartBadge();
      if (redirectToCheckout) {
        window.location.href = '/checkout';
      } else {
        showToast('Added to shopping bag!');
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function openProductModal(idOrSlug) {
    const dialog = document.getElementById('product-modal');
    const body = document.getElementById('modal-product-body');
    body.innerHTML = `<div class="flex justify-center py-12"><div class="spinner"></div></div>`;
    dialog.showModal();

    try {
      const data = await apiFetch(`/api/products/${encodeURIComponent(idOrSlug)}`);
      const p = data.product;
      const reviews = data.reviews || [];
      let chosenSize = p.available_sizes?.[1] || p.available_sizes?.[0] || 'L';
      let chosenColor = p.available_colors?.[0] || '#111111';

      body.innerHTML = `
        <div class="flex justify-between items-start gap-4 mb-4">
          <span class="text-xs uppercase tracking-widest text-[#6F6A63]">${escapeHtml(p.category_name)}</span>
          <button type="button" id="close-modal-btn" class="px-3 py-1 rounded-full border border-[#E5DFD5] text-xs font-semibold hover:bg-[#EAE3D5]">Close</button>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div class="rounded-2xl overflow-hidden bg-[#EAE3D5] aspect-[4/5]">
            <img src="${escapeHtml(p.image_url)}" alt="${escapeHtml(p.name)}" class="w-full h-full object-cover" />
          </div>

          <div class="space-y-5">
            <div>
              <h1 id="modal-product-title" class="font-serif-display text-3xl font-semibold">${escapeHtml(p.name)}</h1>
              <div class="flex items-center gap-3 mt-2">
                <span class="text-xl font-semibold">${formatMoney(p.price)}</span>
                ${p.compare_at_price ? `<span class="text-sm text-[#6F6A63] line-through">${formatMoney(p.compare_at_price)}</span>` : ''}
                <span class="text-xs text-[#6F6A63] ml-auto">&#9733; ${p.rating_avg.toFixed(1)} (${p.review_count} reviews)</span>
              </div>
            </div>

            <p class="text-sm text-[#2B2B2B] leading-relaxed">${escapeHtml(p.description)}</p>

            <div>
              <p class="text-xs font-semibold uppercase tracking-wider mb-2">Color</p>
              <div class="flex gap-2" id="modal-colors">
                ${(p.available_colors || []).map((c, idx) => `
                  <button type="button" data-mc="${escapeHtml(c)}" class="w-7 h-7 rounded-full border border-[#D6C7B2] ${idx === 0 ? 'ring-2 ring-[#111111] ring-offset-2' : ''}" style="background-color: ${escapeHtml(c)}"></button>
                `).join('')}
              </div>
            </div>

            <div>
              <p class="text-xs font-semibold uppercase tracking-wider mb-2">Size</p>
              <div class="flex flex-wrap gap-2" id="modal-sizes">
                ${(p.available_sizes || []).map((s) => `
                  <button type="button" data-ms="${escapeHtml(s)}" class="px-4 py-2 rounded-full text-xs font-semibold border ${s === chosenSize ? 'bg-[#111111] text-white border-[#111111]' : 'border-[#E5DFD5] text-[#111111]'}">${escapeHtml(s)}</button>
                `).join('')}
              </div>
            </div>

            <div class="grid grid-cols-2 gap-3 pt-2">
              <button type="button" id="modal-add-cart" class="py-3 rounded-full border border-[#111111] text-xs font-semibold uppercase tracking-wider hover:bg-[#111111] hover:text-white transition">Add to Cart</button>
              <button type="button" id="modal-buy-now" class="py-3 rounded-full bg-[#111111] text-white text-xs font-semibold uppercase tracking-wider hover:bg-[#2B2B2B] transition">Buy Now</button>
            </div>
          </div>
        </div>

        <!-- Reviews Section -->
        <div class="mt-10 pt-8 border-t border-[#E5DFD5] grid grid-cols-1 md:grid-cols-2 gap-8">
          <div>
            <h2 class="font-serif-display text-2xl font-semibold mb-4">Customer Reviews</h2>
            <div id="modal-reviews-list" class="space-y-3 max-h-64 overflow-y-auto pr-2">
              ${reviews.length ? reviews.map((r) => `
                <div class="p-4 rounded-xl bg-[#FAF8F5] border border-[#E5DFD5]">
                  <div class="flex justify-between text-xs font-semibold">
                    <span>${escapeHtml(r.author_name)}</span>
                    <span>${'&#9733;'.repeat(r.rating)}</span>
                  </div>
                  <p class="text-sm text-[#2B2B2B] mt-1">${escapeHtml(r.comment)}</p>
                </div>
              `).join('') : '<p class="text-sm text-[#6F6A63]">No reviews yet. Be the first to review!</p>'}
            </div>
          </div>

          <form id="review-form" class="space-y-3 bg-[#FAF8F5] p-5 rounded-2xl border border-[#E5DFD5]">
            <h3 class="text-sm font-semibold uppercase tracking-wider">Write a Review</h3>
            <input type="text" id="rev-name" required placeholder="Your Name" value="${escapeHtml(getUser()?.name || '')}" class="w-full px-4 py-2.5 rounded-xl bg-white border border-[#E5DFD5] text-sm" />
            <select id="rev-rating" class="w-full px-4 py-2.5 rounded-xl bg-white border border-[#E5DFD5] text-sm">
              <option value="5">5 Stars — Exceptional</option>
              <option value="4">4 Stars — Great</option>
              <option value="3">3 Stars — Good</option>
              <option value="2">2 Stars — Fair</option>
              <option value="1">1 Star — Poor</option>
            </select>
            <textarea id="rev-comment" required rows="3" placeholder="Share your thoughts on fit, fabric, and print..." class="w-full px-4 py-2.5 rounded-xl bg-white border border-[#E5DFD5] text-sm"></textarea>
            <button type="submit" class="w-full py-2.5 rounded-full bg-[#111111] text-white text-xs font-semibold uppercase tracking-wider">Submit Review</button>
          </form>
        </div>
      `;

      document.getElementById('close-modal-btn').addEventListener('click', () => dialog.close());
      body.querySelectorAll('[data-mc]').forEach((b) => {
        b.addEventListener('click', () => {
          chosenColor = b.dataset.mc;
          body.querySelectorAll('[data-mc]').forEach((x) => {
            x.classList.toggle('ring-2', x.dataset.mc === chosenColor);
            x.classList.toggle('ring-[#111111]', x.dataset.mc === chosenColor);
            x.classList.toggle('ring-offset-2', x.dataset.mc === chosenColor);
          });
        });
      });
      body.querySelectorAll('[data-ms]').forEach((b) => {
        b.addEventListener('click', () => {
          chosenSize = b.dataset.ms;
          body.querySelectorAll('[data-ms]').forEach((x) => {
            const act = x.dataset.ms === chosenSize;
            x.className = `px-4 py-2 rounded-full text-xs font-semibold border ${act ? 'bg-[#111111] text-white border-[#111111]' : 'border-[#E5DFD5] text-[#111111]'}`;
          });
        });
      });

      document.getElementById('modal-add-cart').addEventListener('click', async () => {
        await handleAddToCart(p.id, chosenSize, chosenColor, false);
        dialog.close();
      });
      document.getElementById('modal-buy-now').addEventListener('click', async () => {
        await handleAddToCart(p.id, chosenSize, chosenColor, true);
      });

      document.getElementById('review-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          await apiFetch(`/api/products/${p.id}/reviews`, {
            method: 'POST',
            body: JSON.stringify({
              author_name: document.getElementById('rev-name').value.trim(),
              rating: Number(document.getElementById('rev-rating').value),
              comment: document.getElementById('rev-comment').value.trim()
            })
          });
          showToast('Review submitted!');
          openProductModal(p.id);
          loadProducts();
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    } catch (err) {
      body.innerHTML = `<p class="text-sm text-red-700">${escapeHtml(err.message)}</p>`;
    }
  }

  let searchTimer = null;
  document.getElementById('shop-search').addEventListener('input', (e) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.search = e.target.value.trim();
      loadProducts();
    }, 260);
  });

  document.getElementById('shop-sort').addEventListener('change', (e) => {
    state.sort = e.target.value;
    loadProducts();
  });

  await Promise.all([loadWishlist(), loadCategories(), loadProducts()]);

  if (urlParams.get('product')) {
    openProductModal(urlParams.get('product'));
  }
});
