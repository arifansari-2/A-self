document.addEventListener('DOMContentLoaded', async () => {
  const { apiFetch, formatMoney, escapeHtml, showToast, renderNavbar, renderFooter, getAdminToken, setAdminToken, clearAdminToken, initDialogFallbacks } = window.AselfApp;

  renderNavbar('admin');
  renderFooter();
  initDialogFallbacks();

  const loginView = document.getElementById('admin-login-view');
  const dashView = document.getElementById('admin-dashboard-view');
  let activeTab = 'products';
  let categoriesCache = [];
  let productsCache = [];

  async function checkAdminSession() {
    if (!getAdminToken()) {
      loginView.classList.remove('hidden');
      dashView.classList.add('hidden');
      return;
    }
    try {
      await apiFetch('/api/auth/admin/me');
      loginView.classList.add('hidden');
      dashView.classList.remove('hidden');
      await loadDashboard();
    } catch {
      clearAdminToken();
      loginView.classList.remove('hidden');
      dashView.classList.add('hidden');
    }
  }

  document.getElementById('admin-login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/api/auth/admin/login', {
        method: 'POST',
        body: JSON.stringify({
          email: document.getElementById('adm-email').value.trim(),
          password: document.getElementById('adm-pass').value
        })
      });
      setAdminToken(res.token);
      showToast('Admin authenticated.');
      await checkAdminSession();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  document.getElementById('admin-logout-btn').addEventListener('click', async () => {
    try {
      await apiFetch('/api/auth/admin/logout', { method: 'POST' });
    } catch {}
    clearAdminToken();
    showToast('Admin signed out.');
    await checkAdminSession();
  });

  async function loadDashboard() {
    const [statsData, catData] = await Promise.all([
      apiFetch('/api/admin/stats'),
      apiFetch('/api/categories')
    ]);
    categoriesCache = catData.categories || [];
    const s = statsData.stats;

    document.getElementById('admin-stats').innerHTML = [
      { label: 'Total Revenue', val: formatMoney(s.total_revenue) },
      { label: 'Total Orders', val: `${s.total_orders} (${s.pending_orders} pending)` },
      { label: 'Catalog & Stock', val: `${s.total_products} items (${s.low_stock_products} low)` },
      { label: 'Customers & Designs', val: `${s.total_customers} users / ${s.custom_designs_count} custom` }
    ].map((c) => `
      <div class="bg-white rounded-2xl border border-[#E5DFD5] p-5">
        <p class="text-[11px] uppercase tracking-widest text-[#6F6A63]">${c.label}</p>
        <p class="font-serif-display text-2xl font-semibold mt-1">${c.val}</p>
      </div>
    `).join('');

    await renderTab(activeTab);
  }

  document.querySelectorAll('.adm-tab').forEach((btn) => {
    btn.addEventListener('click', async () => {
      activeTab = btn.dataset.tab;
      document.querySelectorAll('.adm-tab').forEach((b) => {
        const act = b.dataset.tab === activeTab;
        b.className = `adm-tab px-5 py-2 rounded-full text-xs font-semibold uppercase tracking-wider ${act ? 'bg-[#111111] text-white' : 'bg-white border border-[#E5DFD5] text-[#6F6A63]'}`;
      });
      await renderTab(activeTab);
    });
  });

  async function renderTab(tab) {
    const box = document.getElementById('admin-tab-content');
    box.innerHTML = `<div class="flex justify-center py-12"><div class="spinner"></div></div>`;

    if (tab === 'products') {
      const data = await apiFetch('/api/products');
      productsCache = data.products || [];
      box.innerHTML = `
        <div class="bg-white rounded-2xl border border-[#E5DFD5] p-6 space-y-5">
          <div class="flex justify-between items-center">
            <h2 class="font-serif-display text-2xl font-semibold">Products (${productsCache.length})</h2>
            <button type="button" id="open-add-product" class="px-5 py-2.5 rounded-full bg-[#111111] text-white text-xs font-semibold uppercase tracking-wider">+ Add Product</button>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-left text-sm">
              <thead>
                <tr class="border-b border-[#E5DFD5] text-xs uppercase tracking-wider text-[#6F6A63]">
                  <th class="py-3 pr-4">Product</th>
                  <th class="py-3 pr-4">Category</th>
                  <th class="py-3 pr-4">Price</th>
                  <th class="py-3 pr-4">Stock</th>
                  <th class="py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#E5DFD5]">
                ${productsCache.map((p) => `
                  <tr>
                    <td class="py-3 pr-4 flex items-center gap-3">
                      <img src="${escapeHtml(p.image_url)}" class="w-10 h-12 object-cover rounded-lg border border-[#E5DFD5]" />
                      <span class="font-medium">${escapeHtml(p.name)}</span>
                    </td>
                    <td class="py-3 pr-4 text-xs text-[#6F6A63]">${escapeHtml(p.category_name)}</td>
                    <td class="py-3 pr-4 font-semibold">${formatMoney(p.price)}</td>
                    <td class="py-3 pr-4">
                      <span class="px-2.5 py-0.5 rounded-full text-xs font-semibold ${p.stock <= 10 ? 'bg-red-100 text-red-800' : 'bg-[#EAE3D5] text-[#111111]'}">${p.stock}</span>
                    </td>
                    <td class="py-3 text-right space-x-3 text-xs font-semibold">
                      <button type="button" data-edit-prod="${p.id}" class="underline">Edit</button>
                      <button type="button" data-del-prod="${p.id}" class="text-red-700 underline">Delete</button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;

      document.getElementById('open-add-product').addEventListener('click', () => openProductForm(null));
      box.querySelectorAll('[data-edit-prod]').forEach((b) => {
        b.addEventListener('click', () => {
          const p = productsCache.find((x) => x.id === Number(b.dataset.editProd));
          openProductForm(p);
        });
      });
      box.querySelectorAll('[data-del-prod]').forEach((b) => {
        b.addEventListener('click', async () => {
          if (!confirm('Delete this product?')) return;
          await apiFetch(`/api/admin/products/${b.dataset.delProd}`, { method: 'DELETE' });
          showToast('Product deleted.');
          await loadDashboard();
        });
      });
    } else if (tab === 'categories') {
      const data = await apiFetch('/api/categories');
      categoriesCache = data.categories || [];
      box.innerHTML = `
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form id="add-cat-form" class="lg:col-span-4 bg-white rounded-2xl border border-[#E5DFD5] p-6 space-y-4 h-fit">
            <h2 class="font-serif-display text-2xl font-semibold">Add Category</h2>
            <input type="text" id="cat-name" required placeholder="Category Name" class="w-full px-4 py-2.5 rounded-xl bg-[#FAF8F5] border border-[#E5DFD5] text-sm" />
            <textarea id="cat-desc" rows="2" placeholder="Description" class="w-full px-4 py-2.5 rounded-xl bg-[#FAF8F5] border border-[#E5DFD5] text-sm"></textarea>
            <button type="submit" class="w-full py-3 rounded-full bg-[#111111] text-white text-xs font-semibold uppercase tracking-wider">Create Category</button>
          </form>
          <div class="lg:col-span-8 bg-white rounded-2xl border border-[#E5DFD5] p-6 space-y-3">
            <h2 class="font-serif-display text-2xl font-semibold">Categories</h2>
            ${categoriesCache.map((c) => `
              <div class="flex items-center justify-between p-4 rounded-xl bg-[#FAF8F5] border border-[#E5DFD5]">
                <div>
                  <p class="font-semibold text-sm">${escapeHtml(c.name)} <span class="text-xs text-[#6F6A63]">(${c.product_count} products)</span></p>
                  <p class="text-xs text-[#6F6A63]">${escapeHtml(c.description)}</p>
                </div>
                <button type="button" data-del-cat="${c.id}" class="text-xs font-semibold text-red-700 underline">Delete</button>
              </div>
            `).join('')}
          </div>
        </div>
      `;

      document.getElementById('add-cat-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          await apiFetch('/api/admin/categories', {
            method: 'POST',
            body: JSON.stringify({
              name: document.getElementById('cat-name').value.trim(),
              description: document.getElementById('cat-desc').value.trim()
            })
          });
          showToast('Category created.');
          await loadDashboard();
        } catch (err) {
          showToast(err.message, 'error');
        }
      });

      box.querySelectorAll('[data-del-cat]').forEach((b) => {
        b.addEventListener('click', async () => {
          if (!confirm('Delete this category and its products?')) return;
          await apiFetch(`/api/admin/categories/${b.dataset.delCat}`, { method: 'DELETE' });
          showToast('Category deleted.');
          await loadDashboard();
        });
      });
    } else if (tab === 'orders') {
      const data = await apiFetch('/api/admin/orders');
      const orders = data.orders || [];
      box.innerHTML = `
        <div class="bg-white rounded-2xl border border-[#E5DFD5] p-6 space-y-4">
          <h2 class="font-serif-display text-2xl font-semibold">Customer Orders (${orders.length})</h2>
          ${orders.length === 0 ? '<p class="text-sm text-[#6F6A63]">No orders placed yet.</p>' : orders.map((o) => `
            <div class="p-5 rounded-2xl bg-[#FAF8F5] border border-[#E5DFD5] space-y-3">
              <div class="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p class="font-semibold text-sm">${escapeHtml(o.order_number)} &mdash; ${escapeHtml(o.customer_name)}</p>
                  <p class="text-xs text-[#6F6A63]">${escapeHtml(o.customer_email)} &bull; ${escapeHtml(o.customer_phone)} &bull; ${escapeHtml(o.shipping_address)}</p>
                </div>
                <div class="flex items-center gap-3">
                  <span class="font-semibold text-sm">${formatMoney(o.total_price)}</span>
                  <select data-order-status="${o.id}" class="px-3 py-1.5 rounded-full bg-white border border-[#D6C7B2] text-xs font-semibold">
                    ${['Pending', 'Processing', 'Printing', 'Shipped', 'Delivered', 'Cancelled'].map((st) => `
                      <option value="${st}" ${o.status === st ? 'selected' : ''}>${st}</option>
                    `).join('')}
                  </select>
                </div>
              </div>
              <div class="flex flex-wrap gap-3 pt-2 border-t border-[#E5DFD5]">
                ${(o.items || []).map((it) => `
                  <div class="flex items-center gap-2 bg-white px-3 py-2 rounded-xl border border-[#E5DFD5] text-xs">
                    <img src="${escapeHtml(it.custom_preview_front || it.item_image)}" class="w-9 h-11 object-cover rounded" />
                    <div>
                      <p class="font-semibold">${escapeHtml(it.item_name)}</p>
                      <p class="text-[#6F6A63]">${escapeHtml(it.size)} &times; ${it.quantity}</p>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>
          `).join('')}
        </div>
      `;

      box.querySelectorAll('[data-order-status]').forEach((sel) => {
        sel.addEventListener('change', async () => {
          try {
            const res = await apiFetch(`/api/admin/orders/${sel.dataset.orderStatus}/status`, {
              method: 'PUT',
              body: JSON.stringify({ status: sel.value })
            });
            showToast(res.message);
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      });
    } else if (tab === 'customers') {
      const data = await apiFetch('/api/admin/customers');
      const customers = data.customers || [];
      box.innerHTML = `
        <div class="bg-white rounded-2xl border border-[#E5DFD5] p-6 space-y-4">
          <h2 class="font-serif-display text-2xl font-semibold">Registered Customers (${customers.length})</h2>
          <div class="overflow-x-auto">
            <table class="w-full text-left text-sm">
              <thead>
                <tr class="border-b border-[#E5DFD5] text-xs uppercase tracking-wider text-[#6F6A63]">
                  <th class="py-3 pr-4">Name</th>
                  <th class="py-3 pr-4">Email</th>
                  <th class="py-3 pr-4">Phone</th>
                  <th class="py-3 pr-4">Orders</th>
                  <th class="py-3 text-right">Total Spent</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#E5DFD5]">
                ${customers.map((c) => `
                  <tr>
                    <td class="py-3 pr-4 font-medium">${escapeHtml(c.name)}</td>
                    <td class="py-3 pr-4 text-xs text-[#6F6A63]">${escapeHtml(c.email)}</td>
                    <td class="py-3 pr-4 text-xs text-[#6F6A63]">${escapeHtml(c.phone || '—')}</td>
                    <td class="py-3 pr-4">${c.order_count}</td>
                    <td class="py-3 text-right font-semibold">${formatMoney(c.total_spent)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }
  }

  function openProductForm(product) {
    const dialog = document.getElementById('product-form-modal');
    const catSelect = document.getElementById('pf-category');
    catSelect.innerHTML = categoriesCache.map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');

    document.getElementById('pf-title').textContent = product ? 'Edit Product' : 'Add Product';
    document.getElementById('pf-id').value = product ? product.id : '';
    document.getElementById('pf-name').value = product ? product.name : '';
    if (product) catSelect.value = product.category_id;
    document.getElementById('pf-price').value = product ? product.price : '';
    document.getElementById('pf-compare').value = product?.compare_at_price || '';
    document.getElementById('pf-stock').value = product ? product.stock : 30;
    document.getElementById('pf-image').value = product ? product.image_url : '';
    document.getElementById('pf-sizes').value = product ? (product.available_sizes || []).join(',') : 'S,M,L,XL,XXL';
    document.getElementById('pf-colors').value = product ? (product.available_colors || []).join(',') : '#111111,#FFFFFF,#D6C7B2';
    document.getElementById('pf-desc').value = product ? product.description : '';
    document.getElementById('pf-featured').checked = Boolean(product?.is_featured);
    document.getElementById('pf-bestseller').checked = Boolean(product?.is_bestseller);

    dialog.showModal();
  }

  document.getElementById('pf-close').addEventListener('click', () => {
    document.getElementById('product-form-modal').close();
  });

  document.getElementById('product-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('pf-id').value;
    const payload = {
      name: document.getElementById('pf-name').value.trim(),
      category_id: Number(document.getElementById('pf-category').value),
      price: Number(document.getElementById('pf-price').value),
      compare_at_price: document.getElementById('pf-compare').value ? Number(document.getElementById('pf-compare').value) : null,
      stock: Number(document.getElementById('pf-stock').value),
      image_url: document.getElementById('pf-image').value.trim(),
      available_sizes: document.getElementById('pf-sizes').value,
      available_colors: document.getElementById('pf-colors').value,
      description: document.getElementById('pf-desc').value.trim(),
      is_featured: document.getElementById('pf-featured').checked,
      is_bestseller: document.getElementById('pf-bestseller').checked
    };

    try {
      if (id) {
        await apiFetch(`/api/admin/products/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
        showToast('Product updated!');
      } else {
        await apiFetch('/api/admin/products', { method: 'POST', body: JSON.stringify(payload) });
        showToast('Product created!');
      }
      document.getElementById('product-form-modal').close();
      await loadDashboard();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  await checkAdminSession();
});
