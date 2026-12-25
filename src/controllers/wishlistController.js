const db = require('../db');
const { parseProduct } = require('./productController');

exports.getWishlist = async (req, res) => {
  const rows = await db.all(
    `SELECT p.*, c.name as category_name, c.slug as category_slug
     FROM wishlist_items w
     JOIN products p ON w.product_id = p.id
     JOIN categories c ON p.category_id = c.id
     WHERE w.user_id = ?
     ORDER BY w.created_at DESC`,
    [req.user.id]
  );
  res.json({ items: rows.map(parseProduct) });
};

exports.toggleWishlist = async (req, res) => {
  const productId = Number(req.body.product_id || req.params.productId);
  if (!productId) {
    return res.status(400).json({ error: 'Valid product_id is required.' });
  }

  const product = await db.get('SELECT id FROM products WHERE id = ?', [productId]);
  if (!product) {
    return res.status(404).json({ error: 'Product not found.' });
  }

  const existing = await db.get(
    'SELECT id FROM wishlist_items WHERE user_id = ? AND product_id = ?',
    [req.user.id, productId]
  );

  let wishlisted = false;
  if (existing) {
    await db.run('DELETE FROM wishlist_items WHERE id = ?', [existing.id]);
    wishlisted = false;
  } else {
    await db.run(
      'INSERT INTO wishlist_items (user_id, product_id) VALUES (?, ?)',
      [req.user.id, productId]
    );
    wishlisted = true;
  }

  res.json({
    wishlisted,
    message: wishlisted ? 'Saved to your wishlist.' : 'Removed from your wishlist.'
  });
};
