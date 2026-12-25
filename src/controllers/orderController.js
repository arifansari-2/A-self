const crypto = require('crypto');
const db = require('../db');
const { fetchCartPayload, buildOwnerWhere } = require('./cartController');

function generateOrderNumber() {
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `AC-${datePart}-${rand}`;
}

exports.createOrder = async (req, res) => {
  const customer_name = String(req.body.customer_name || '').trim();
  const customer_email = String(req.body.customer_email || '').trim().toLowerCase();
  const customer_phone = String(req.body.customer_phone || '').trim();
  const shipping_address = String(req.body.shipping_address || '').trim();
  const payment_method = String(req.body.payment_method || 'COD').trim().toUpperCase();
  const notes = String(req.body.notes || '').trim();

  if (customer_name.length < 2) {
    return res.status(400).json({ error: 'Full name is required.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer_email)) {
    return res.status(400).json({ error: 'Valid email address is required.' });
  }
  if (customer_phone.length < 7) {
    return res.status(400).json({ error: 'Valid phone number is required.' });
  }
  if (shipping_address.length < 10) {
    return res.status(400).json({ error: 'Complete shipping address is required.' });
  }

  const allowedPaymentMethods = new Set(['COD', 'STRIPE_READY', 'RAZORPAY_READY']);
  const normalizedMethod = allowedPaymentMethods.has(payment_method) ? payment_method : 'COD';

  const cart = await fetchCartPayload(req, res);
  if (!cart.items || cart.items.length === 0) {
    return res.status(400).json({ error: 'Your cart is empty.' });
  }

  // Verify stock for standard products
  for (const item of cart.items) {
    if (item.product_id) {
      const product = await db.get('SELECT stock, name FROM products WHERE id = ?', [item.product_id]);
      if (!product || Number(product.stock) < item.quantity) {
        return res.status(400).json({
          error: `Insufficient stock for ${item.name}. Available: ${product ? product.stock : 0}.`
        });
      }
    }
  }

  const orderNumber = generateOrderNumber();
  const paymentStatus = normalizedMethod === 'COD' ? 'Cash on Delivery' : 'Awaiting Gateway';

  const orderRes = await db.run(
    `INSERT INTO orders (
      order_number, user_id, customer_name, customer_email, customer_phone,
      shipping_address, subtotal, shipping_fee, total_price,
      payment_method, payment_status, status, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      orderNumber,
      req.user?.id || null,
      customer_name,
      customer_email,
      customer_phone,
      shipping_address,
      cart.subtotal,
      cart.shipping_fee,
      cart.total,
      normalizedMethod,
      paymentStatus,
      'Pending',
      notes
    ]
  );

  const orderId = orderRes.lastInsertRowid;

  for (const item of cart.items) {
    await db.run(
      `INSERT INTO order_items (
        order_id, product_id, custom_design_id, item_name, item_image,
        size, color, quantity, unit_price, custom_preview_front, custom_preview_back
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        orderId,
        item.product_id || null,
        item.custom_design_id || null,
        item.name,
        item.image_url,
        item.size,
        item.color,
        item.quantity,
        item.unit_price,
        item.custom_front_preview || '',
        item.custom_back_preview || ''
      ]
    );

    if (item.product_id) {
      await db.run(
        'UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?',
        [item.quantity, item.product_id, item.quantity]
      );
    }
  }

  // Clear cart
  const { clause, param } = buildOwnerWhere(req, res);
  await db.run(`DELETE FROM cart_items WHERE id IN (SELECT ci.id FROM cart_items ci WHERE ${clause})`, [param]);

  const order = await db.get('SELECT * FROM orders WHERE id = ?', [orderId]);
  const items = await db.all('SELECT * FROM order_items WHERE order_id = ?', [orderId]);

  res.status(201).json({
    order: { ...order, items },
    message: 'Order placed successfully!'
  });
};

exports.getMyOrders = async (req, res) => {
  const orders = await db.all(
    'SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC',
    [req.user.id]
  );

  const enriched = [];
  for (const ord of orders) {
    const items = await db.all('SELECT * FROM order_items WHERE order_id = ?', [ord.id]);
    enriched.push({ ...ord, items });
  }

  res.json({ orders: enriched });
};

exports.getOrderByNumber = async (req, res) => {
  const { orderNumber } = req.params;
  const order = await db.get('SELECT * FROM orders WHERE order_number = ?', [orderNumber]);
  if (!order) {
    return res.status(404).json({ error: 'Order not found.' });
  }
  const items = await db.all('SELECT * FROM order_items WHERE order_id = ?', [order.id]);
  res.json({ order: { ...order, items } });
};
