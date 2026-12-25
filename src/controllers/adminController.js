const db = require('../db');
const { parseProduct } = require('./productController');

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

exports.getDashboardStats = async (_req, res) => {
  const revenueRow = await db.get(
    "SELECT COALESCE(SUM(total_price), 0) as total_revenue, COUNT(*) as total_orders FROM orders WHERE status != 'Cancelled'"
  );
  const pendingRow = await db.get(
    "SELECT COUNT(*) as count FROM orders WHERE status = 'Pending'"
  );
  const productsRow = await db.get('SELECT COUNT(*) as count FROM products');
  const lowStockRow = await db.get('SELECT COUNT(*) as count FROM products WHERE stock <= 10');
  const usersRow = await db.get('SELECT COUNT(*) as count FROM users');
  const customDesignsRow = await db.get('SELECT COUNT(*) as count FROM custom_designs');

  const recentOrders = await db.all(
    'SELECT * FROM orders ORDER BY created_at DESC LIMIT 8'
  );

  res.json({
    stats: {
      total_revenue: Number(Number(revenueRow?.total_revenue || 0).toFixed(2)),
      total_orders: Number(revenueRow?.total_orders || 0),
      pending_orders: Number(pendingRow?.count || 0),
      total_products: Number(productsRow?.count || 0),
      low_stock_products: Number(lowStockRow?.count || 0),
      total_customers: Number(usersRow?.count || 0),
      custom_designs_count: Number(customDesignsRow?.count || 0)
    },
    recent_orders: recentOrders
  });
};

exports.createProduct = async (req, res) => {
  const {
    category_id,
    name,
    description,
    price,
    compare_at_price,
    image_url,
    available_sizes,
    available_colors,
    stock,
    is_featured,
    is_bestseller
  } = req.body;

  if (!name || !category_id || price === undefined || !image_url) {
    return res.status(400).json({ error: 'Name, category, price, and image URL are required.' });
  }

  const baseSlug = slugify(name);
  const slug = `${baseSlug}-${Date.now().toString(36)}`;

  const sizes = Array.isArray(available_sizes)
    ? available_sizes
    : String(available_sizes || 'S,M,L,XL,XXL').split(',').map((s) => s.trim()).filter(Boolean);

  const colors = Array.isArray(available_colors)
    ? available_colors
    : String(available_colors || '#111111,#FFFFFF,#D6C7B2').split(',').map((c) => c.trim()).filter(Boolean);

  const result = await db.run(
    `INSERT INTO products (
      category_id, name, slug, description, price, compare_at_price,
      image_url, available_sizes, available_colors, stock, is_featured, is_bestseller
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      Number(category_id),
      String(name).trim(),
      slug,
      String(description || '').trim() || 'Premium Aself-Craft garment.',
      Number(price),
      compare_at_price ? Number(compare_at_price) : null,
      String(image_url).trim(),
      JSON.stringify(sizes),
      JSON.stringify(colors),
      Number(stock ?? 25),
      is_featured ? 1 : 0,
      is_bestseller ? 1 : 0
    ]
  );

  const created = await db.get(
    'SELECT p.*, c.name as category_name FROM products p JOIN categories c ON p.category_id = c.id WHERE p.id = ?',
    [result.lastInsertRowid]
  );
  res.status(201).json({ product: parseProduct(created), message: 'Product created.' });
};

exports.updateProduct = async (req, res) => {
  const id = Number(req.params.id);
  const existing = await db.get('SELECT * FROM products WHERE id = ?', [id]);
  if (!existing) {
    return res.status(404).json({ error: 'Product not found.' });
  }

  const {
    category_id,
    name,
    description,
    price,
    compare_at_price,
    image_url,
    available_sizes,
    available_colors,
    stock,
    is_featured,
    is_bestseller
  } = req.body;

  const sizes = available_sizes
    ? (Array.isArray(available_sizes) ? JSON.stringify(available_sizes) : JSON.stringify(String(available_sizes).split(',').map((s) => s.trim()).filter(Boolean)))
    : existing.available_sizes;

  const colors = available_colors
    ? (Array.isArray(available_colors) ? JSON.stringify(available_colors) : JSON.stringify(String(available_colors).split(',').map((c) => c.trim()).filter(Boolean)))
    : existing.available_colors;

  await db.run(
    `UPDATE products SET
      category_id = ?, name = ?, description = ?, price = ?, compare_at_price = ?,
      image_url = ?, available_sizes = ?, available_colors = ?, stock = ?,
      is_featured = ?, is_bestseller = ?
     WHERE id = ?`,
    [
      category_id !== undefined ? Number(category_id) : existing.category_id,
      name !== undefined ? String(name).trim() : existing.name,
      description !== undefined ? String(description).trim() : existing.description,
      price !== undefined ? Number(price) : existing.price,
      compare_at_price !== undefined ? (compare_at_price ? Number(compare_at_price) : null) : existing.compare_at_price,
      image_url !== undefined ? String(image_url).trim() : existing.image_url,
      sizes,
      colors,
      stock !== undefined ? Number(stock) : existing.stock,
      is_featured !== undefined ? (is_featured ? 1 : 0) : existing.is_featured,
      is_bestseller !== undefined ? (is_bestseller ? 1 : 0) : existing.is_bestseller,
      id
    ]
  );

  const updated = await db.get(
    'SELECT p.*, c.name as category_name FROM products p JOIN categories c ON p.category_id = c.id WHERE p.id = ?',
    [id]
  );
  res.json({ product: parseProduct(updated), message: 'Product updated.' });
};

exports.deleteProduct = async (req, res) => {
  const id = Number(req.params.id);
  const resDel = await db.run('DELETE FROM products WHERE id = ?', [id]);
  if (resDel.changes === 0) {
    return res.status(404).json({ error: 'Product not found.' });
  }
  res.json({ message: 'Product deleted.' });
};

exports.createCategory = async (req, res) => {
  const name = String(req.body.name || '').trim();
  const description = String(req.body.description || '').trim();
  const image_url = String(req.body.image_url || '').trim();

  if (name.length < 2) {
    return res.status(400).json({ error: 'Category name is required.' });
  }

  const slug = slugify(name);
  const existing = await db.get('SELECT id FROM categories WHERE slug = ?', [slug]);
  if (existing) {
    return res.status(409).json({ error: 'A category with this name already exists.' });
  }

  const result = await db.run(
    'INSERT INTO categories (name, slug, description, image_url) VALUES (?, ?, ?, ?)',
    [name, slug, description, image_url]
  );
  const category = await db.get('SELECT * FROM categories WHERE id = ?', [result.lastInsertRowid]);
  res.status(201).json({ category, message: 'Category created.' });
};

exports.deleteCategory = async (req, res) => {
  const id = Number(req.params.id);
  const resDel = await db.run('DELETE FROM categories WHERE id = ?', [id]);
  if (resDel.changes === 0) {
    return res.status(404).json({ error: 'Category not found.' });
  }
  res.json({ message: 'Category deleted.' });
};

exports.getAllOrders = async (_req, res) => {
  const orders = await db.all('SELECT * FROM orders ORDER BY created_at DESC');
  const enriched = [];
  for (const ord of orders) {
    const items = await db.all('SELECT * FROM order_items WHERE order_id = ?', [ord.id]);
    enriched.push({ ...ord, items });
  }
  res.json({ orders: enriched });
};

exports.updateOrderStatus = async (req, res) => {
  const id = Number(req.params.id);
  const status = String(req.body.status || '').trim();
  const allowed = new Set(['Pending', 'Processing', 'Printing', 'Shipped', 'Delivered', 'Cancelled']);
  if (!allowed.has(status)) {
    return res.status(400).json({ error: 'Invalid order status.' });
  }

  const existing = await db.get('SELECT id FROM orders WHERE id = ?', [id]);
  if (!existing) {
    return res.status(404).json({ error: 'Order not found.' });
  }

  await db.run('UPDATE orders SET status = ? WHERE id = ?', [status, id]);
  const updated = await db.get('SELECT * FROM orders WHERE id = ?', [id]);
  res.json({ order: updated, message: `Order status updated to ${status}.` });
};

exports.getCustomers = async (_req, res) => {
  const customers = await db.all(
    `SELECT u.id, u.name, u.email, u.phone, u.address, u.created_at,
            COUNT(o.id) as order_count,
            COALESCE(SUM(o.total_price), 0) as total_spent
     FROM users u
     LEFT JOIN orders o ON o.user_id = u.id
     GROUP BY u.id
     ORDER BY u.created_at DESC`
  );
  res.json({ customers });
};
