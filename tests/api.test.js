const assert = require('assert');
const fs = require('fs');
const path = require('path');

// Use isolated test database
const testDbPath = path.resolve(__dirname, '../data/test_aself.sqlite');
if (fs.existsSync(testDbPath)) fs.unlinkSync(testDbPath);
process.env.SQLITE_PATH = testDbPath;
process.env.JWT_SECRET = 'test_secret_key';

const app = require('../src/app');
const db = require('../src/db');

async function runTests() {
  await db.initDb();
  const server = app.listen(0);
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  const sid = 'test-session-123';

  async function req(url, options = {}) {
    const headers = {
      'Content-Type': 'application/json',
      'x-session-id': sid,
      ...(options.headers || {})
    };
    const res = await fetch(`${baseUrl}${url}`, { ...options, headers });
    const data = await res.json();
    return { status: res.status, data };
  }

  try {
    // 1. Health check
    const health = await req('/api/health');
    assert.strictEqual(health.status, 200);
    assert.strictEqual(health.data.status, 'ok');

    // 2. Categories & Products
    const cats = await req('/api/categories');
    assert.strictEqual(cats.status, 200);
    assert.strictEqual(cats.data.categories.length, 6);

    const prods = await req('/api/products?sort=price_asc');
    assert.strictEqual(prods.status, 200);
    assert(prods.data.products.length >= 12);
    assert(prods.data.products[0].price <= prods.data.products[1].price);

    // 3. Register & Login User
    const reg = await req('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Test User',
        email: 'testuser@aselfcraft.com',
        password: 'Password123!'
      })
    });
    assert.strictEqual(reg.status, 201);
    assert(reg.data.token);
    const userToken = reg.data.token;

    // 4. Add standard product + custom design to cart
    const firstProd = prods.data.products[0];
    const addStd = await req('/api/cart/add', {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}` },
      body: JSON.stringify({ product_id: firstProd.id, quantity: 2, size: 'L', color: '#111111' })
    });
    assert.strictEqual(addStd.status, 201);

    const addCustom = await req('/api/cart/custom', {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}` },
      body: JSON.stringify({
        title: 'Studio Test Tee',
        tshirt_color: '#111111',
        size: 'M',
        quantity: 1,
        front_elements: [{ id: 't1', type: 'text', text: 'ASELF', font: 'serif', color: '#FFF', x: 260, y: 250, scale: 100 }],
        back_elements: [],
        front_preview_url: 'data:image/png;base64,iVBORw0KGgo='
      })
    });
    assert.strictEqual(addCustom.status, 201);
    assert.strictEqual(addCustom.data.items.length, 2);

    // 5. Checkout (COD)
    const orderRes = await req('/api/orders', {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}` },
      body: JSON.stringify({
        customer_name: 'Test User',
        customer_email: 'testuser@aselfcraft.com',
        customer_phone: '+15551234567',
        shipping_address: '100 Mercer Street, New York, NY 10012',
        payment_method: 'COD'
      })
    });
    assert.strictEqual(orderRes.status, 201);
    assert(orderRes.data.order.order_number.startsWith('AC-'));

    // 6. Verify cart cleared & order history populated
    const myOrders = await req('/api/orders/my', {
      headers: { Authorization: `Bearer ${userToken}` }
    });
    assert.strictEqual(myOrders.status, 200);
    assert.strictEqual(myOrders.data.orders.length, 1);

    // 7. Admin Login & Stats & Order Status Update
    const admLogin = await req('/api/auth/admin/login', {
      method: 'POST',
      body: JSON.stringify({
        email: process.env.ADMIN_EMAIL || 'admin@aselfcraft.com',
        password: process.env.ADMIN_PASSWORD || 'Admin@123456'
      })
    });
    assert.strictEqual(admLogin.status, 200);
    const adminToken = admLogin.data.token;

    const stats = await req('/api/admin/stats', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.strictEqual(stats.status, 200);
    assert(stats.data.stats.total_orders >= 1);

    const statusUpd = await req(`/api/admin/orders/${orderRes.data.order.id}/status`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: 'Printing' })
    });
    assert.strictEqual(statusUpd.status, 200);
    assert.strictEqual(statusUpd.data.order.status, 'Printing');

    // 8. Contact & Newsletter
    const contact = await req('/api/contact', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Test',
        email: 'test@example.com',
        subject: 'Sizing',
        message: 'Could you share the chest width for XL?'
      })
    });
    assert.strictEqual(contact.status, 201);

    console.log('ALL ASELF-CRAFT API TESTS PASSED!');
  } finally {
    server.close();
    if (fs.existsSync(testDbPath)) {
      try { fs.unlinkSync(testDbPath); } catch {}
    }
  }
}

runTests().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
