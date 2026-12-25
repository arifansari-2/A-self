const db = require('../db');

function parseProduct(row) {
  if (!row) return null;
  let sizes = ['S', 'M', 'L', 'XL', 'XXL'];
  let colors = ['#111111', '#FFFFFF', '#D6C7B2'];
  try {
    sizes = JSON.parse(row.available_sizes || '[]');
  } catch {}
  try {
    colors = JSON.parse(row.available_colors || '[]');
  } catch {}

  return {
    ...row,
    price: Number(row.price),
    compare_at_price: row.compare_at_price ? Number(row.compare_at_price) : null,
    available_sizes: sizes,
    available_colors: colors,
    stock: Number(row.stock),
    is_featured: Boolean(row.is_featured),
    is_bestseller: Boolean(row.is_bestseller),
    rating_avg: Number(row.rating_avg || 0),
    review_count: Number(row.review_count || 0)
  };
}

exports.getCategories = async (_req, res) => {
  const categories = await db.all(
    `SELECT c.*, COUNT(p.id) as product_count
     FROM categories c
     LEFT JOIN products p ON p.category_id = c.id
     GROUP BY c.id
     ORDER BY c.id ASC`
  );
  res.json({ categories });
};

exports.getProducts = async (req, res) => {
  const { search, category, sort, featured, bestseller } = req.query;

  const conditions = [];
  const params = [];

  if (search && String(search).trim()) {
    const q = `%${String(search).trim().toLowerCase()}%`;
    conditions.push('(LOWER(p.name) LIKE ? OR LOWER(p.description) LIKE ? OR LOWER(c.name) LIKE ?)');
    params.push(q, q, q);
  }

  if (category && category !== 'all') {
    if (/^\d+$/.test(String(category))) {
      conditions.push('p.category_id = ?');
      params.push(Number(category));
    } else {
      conditions.push('c.slug = ?');
      params.push(String(category));
    }
  }

  if (featured === 'true' || featured === '1') {
    conditions.push('p.is_featured = 1');
  }
  if (bestseller === 'true' || bestseller === '1') {
    conditions.push('p.is_bestseller = 1');
  }

  let orderBy = 'p.created_at DESC, p.id DESC';
  if (sort === 'price_asc') orderBy = 'p.price ASC';
  else if (sort === 'price_desc') orderBy = 'p.price DESC';
  else if (sort === 'bestseller') orderBy = 'p.is_bestseller DESC, p.rating_avg DESC';
  else if (sort === 'rating') orderBy = 'p.rating_avg DESC';

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const rows = await db.all(
    `SELECT p.*, c.name as category_name, c.slug as category_slug
     FROM products p
     JOIN categories c ON p.category_id = c.id
     ${whereClause}
     ORDER BY ${orderBy}`,
    params
  );

  res.json({ products: rows.map(parseProduct) });
};

exports.getProductById = async (req, res) => {
  const { id } = req.params;
  const isNumeric = /^\d+$/.test(String(id));

  const row = await db.get(
    `SELECT p.*, c.name as category_name, c.slug as category_slug
     FROM products p
     JOIN categories c ON p.category_id = c.id
     WHERE ${isNumeric ? 'p.id = ?' : 'p.slug = ?'}`,
    [isNumeric ? Number(id) : id]
  );

  if (!row) {
    return res.status(404).json({ error: 'Product not found.' });
  }

  const reviews = await db.all(
    'SELECT * FROM reviews WHERE product_id = ? ORDER BY created_at DESC',
    [row.id]
  );

  res.json({
    product: parseProduct(row),
    reviews
  });
};

exports.addReview = async (req, res) => {
  const productId = Number(req.params.id);
  const authorName = String(req.body.author_name || req.user?.name || '').trim();
  const rating = Number(req.body.rating);
  const comment = String(req.body.comment || '').trim();

  const product = await db.get('SELECT id FROM products WHERE id = ?', [productId]);
  if (!product) {
    return res.status(404).json({ error: 'Product not found.' });
  }
  if (!authorName || authorName.length < 2) {
    return res.status(400).json({ error: 'Please provide your name.' });
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ error: 'Rating must be between 1 and 5.' });
  }
  if (!comment || comment.length < 5) {
    return res.status(400).json({ error: 'Please write a brief review (at least 5 characters).' });
  }

  const resInsert = await db.run(
    'INSERT INTO reviews (product_id, user_id, author_name, rating, comment) VALUES (?, ?, ?, ?, ?)',
    [productId, req.user?.id || null, authorName, rating, comment]
  );

  const stats = await db.get(
    'SELECT AVG(rating) as avg_rating, COUNT(*) as total FROM reviews WHERE product_id = ?',
    [productId]
  );
  await db.run(
    'UPDATE products SET rating_avg = ?, review_count = ? WHERE id = ?',
    [Number(Number(stats.avg_rating || 5).toFixed(1)), Number(stats.total || 1), productId]
  );

  const review = await db.get('SELECT * FROM reviews WHERE id = ?', [resInsert.lastInsertRowid]);
  res.status(201).json({ review, message: 'Thank you for your review!' });
};

exports.parseProduct = parseProduct;
