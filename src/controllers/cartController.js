const db = require('../db');
const { getOrCreateSessionId } = require('../middleware/auth');

function buildOwnerWhere(req, res) {
  if (req.user && req.user.id) {
    return { clause: 'ci.user_id = ?', param: req.user.id };
  }
  const sid = getOrCreateSessionId(req, res);
  return { clause: 'ci.session_id = ? AND ci.user_id IS NULL', param: sid };
}

async function fetchCartPayload(req, res) {
  const { clause, param } = buildOwnerWhere(req, res);

  const rows = await db.all(
    `SELECT ci.*,
            p.name as product_name,
            p.slug as product_slug,
            p.image_url as product_image,
            p.stock as product_stock,
            cd.title as custom_title,
            cd.front_preview_url as custom_front_preview,
            cd.back_preview_url as custom_back_preview,
            cd.front_elements_json as custom_front_elements,
            cd.back_elements_json as custom_back_elements
     FROM cart_items ci
     LEFT JOIN products p ON ci.product_id = p.id
     LEFT JOIN custom_designs cd ON ci.custom_design_id = cd.id
     WHERE ${clause}
     ORDER BY ci.created_at DESC, ci.id DESC`,
    [param]
  );

  const items = rows.map((r) => ({
    id: r.id,
    product_id: r.product_id,
    custom_design_id: r.custom_design_id,
    is_custom: Boolean(r.custom_design_id),
    name: r.custom_design_id ? (r.custom_title || 'Custom Aself-Craft Tee') : r.product_name,
    image_url: r.custom_design_id
      ? (r.custom_front_preview || r.custom_back_preview || '')
      : (r.product_image || ''),
    custom_front_preview: r.custom_front_preview || '',
    custom_back_preview: r.custom_back_preview || '',
    size: r.size,
    color: r.color,
    quantity: Number(r.quantity),
    unit_price: Number(r.unit_price),
    line_total: Number((Number(r.unit_price) * Number(r.quantity)).toFixed(2)),
    stock: r.product_stock !== null && r.product_stock !== undefined ? Number(r.product_stock) : 99
  }));

  const subtotal = Number(items.reduce((sum, i) => sum + i.line_total, 0).toFixed(2));
  const shipping_fee = subtotal === 0 || subtotal >= 75 ? 0 : 6.00;
  const total = Number((subtotal + shipping_fee).toFixed(2));
  const item_count = items.reduce((sum, i) => sum + i.quantity, 0);

  return { items, subtotal, shipping_fee, total, item_count };
}

exports.getCart = async (req, res) => {
  const cart = await fetchCartPayload(req, res);
  res.json(cart);
};

exports.addToCart = async (req, res) => {
  const productId = Number(req.body.product_id);
  const quantity = Math.max(1, Math.min(20, Number(req.body.quantity || 1)));
  const size = String(req.body.size || 'L').trim();
  const color = String(req.body.color || '#111111').trim();

  if (!productId) {
    return res.status(400).json({ error: 'Valid product_id is required.' });
  }

  const product = await db.get('SELECT * FROM products WHERE id = ?', [productId]);
  if (!product) {
    return res.status(404).json({ error: 'Product not found.' });
  }
  if (Number(product.stock) < quantity) {
    return res.status(400).json({ error: 'Requested quantity exceeds available stock.' });
  }

  const userId = req.user?.id || null;
  const sid = userId ? null : getOrCreateSessionId(req, res);

  const existing = userId
    ? await db.get(
        'SELECT * FROM cart_items WHERE user_id = ? AND product_id = ? AND size = ? AND color = ? AND custom_design_id IS NULL',
        [userId, productId, size, color]
      )
    : await db.get(
        'SELECT * FROM cart_items WHERE session_id = ? AND user_id IS NULL AND product_id = ? AND size = ? AND color = ? AND custom_design_id IS NULL',
        [sid, productId, size, color]
      );

  if (existing) {
    const newQty = Math.min(Number(product.stock), Number(existing.quantity) + quantity);
    await db.run('UPDATE cart_items SET quantity = ? WHERE id = ?', [newQty, existing.id]);
  } else {
    await db.run(
      'INSERT INTO cart_items (user_id, session_id, product_id, quantity, size, color, unit_price) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [userId, sid, productId, quantity, size, color, Number(product.price)]
    );
  }

  const cart = await fetchCartPayload(req, res);
  res.status(201).json({ ...cart, message: 'Added to cart.' });
};

exports.addCustomDesignToCart = async (req, res) => {
  const {
    title,
    tshirt_color,
    size,
    quantity,
    front_elements,
    back_elements,
    front_preview_url,
    back_preview_url
  } = req.body;

  const qty = Math.max(1, Math.min(20, Number(quantity || 1)));
  const selectedSize = String(size || 'L').trim();
  const selectedColor = String(tshirt_color || '#111111').trim();
  const frontEls = Array.isArray(front_elements) ? front_elements : [];
  const backEls = Array.isArray(back_elements) ? back_elements : [];

  if (frontEls.length === 0 && backEls.length === 0) {
    return res.status(400).json({ error: 'Please add at least one text or image element to your T-shirt design.' });
  }

  // Server-side transparent pricing calculation:
  // Base custom tee: $34.00 + $5.00 per printed side (front/back) + $2.00 per uploaded image element
  const hasFront = frontEls.length > 0;
  const hasBack = backEls.length > 0;
  const imageCount = [...frontEls, ...backEls].filter((el) => el.type === 'image').length;
  const unitPrice = Number((34 + (hasFront ? 5 : 0) + (hasBack ? 5 : 0) + imageCount * 2).toFixed(2));

  const userId = req.user?.id || null;
  const sid = userId ? null : getOrCreateSessionId(req, res);

  const designRes = await db.run(
    `INSERT INTO custom_designs (
      user_id, session_id, title, tshirt_color, size,
      front_elements_json, back_elements_json,
      front_preview_url, back_preview_url, unit_price
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      userId,
      sid,
      String(title || 'Custom Studio Tee').trim(),
      selectedColor,
      selectedSize,
      JSON.stringify(frontEls),
      JSON.stringify(backEls),
      String(front_preview_url || ''),
      String(back_preview_url || ''),
      unitPrice
    ]
  );

  await db.run(
    'INSERT INTO cart_items (user_id, session_id, custom_design_id, quantity, size, color, unit_price) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [userId, sid, designRes.lastInsertRowid, qty, selectedSize, selectedColor, unitPrice]
  );

  const cart = await fetchCartPayload(req, res);
  res.status(201).json({ ...cart, message: 'Custom T-shirt added to cart!' });
};

exports.updateCartItem = async (req, res) => {
  const id = Number(req.params.id);
  const quantity = Number(req.body.quantity);
  const { clause, param } = buildOwnerWhere(req, res);

  const item = await db.get(
    `SELECT ci.* FROM cart_items ci WHERE ci.id = ? AND (${clause})`,
    [id, param]
  );
  if (!item) {
    return res.status(404).json({ error: 'Cart item not found.' });
  }

  if (quantity <= 0) {
    await db.run('DELETE FROM cart_items WHERE id = ?', [id]);
  } else {
    const capped = Math.min(20, Math.floor(quantity));
    await db.run('UPDATE cart_items SET quantity = ? WHERE id = ?', [capped, id]);
  }

  const cart = await fetchCartPayload(req, res);
  res.json(cart);
};

exports.removeCartItem = async (req, res) => {
  const id = Number(req.params.id);
  const { clause, param } = buildOwnerWhere(req, res);

  const item = await db.get(
    `SELECT ci.* FROM cart_items ci WHERE ci.id = ? AND (${clause})`,
    [id, param]
  );
  if (!item) {
    return res.status(404).json({ error: 'Cart item not found.' });
  }

  await db.run('DELETE FROM cart_items WHERE id = ?', [id]);
  const cart = await fetchCartPayload(req, res);
  res.json({ ...cart, message: 'Item removed from cart.' });
};

exports.fetchCartPayload = fetchCartPayload;
exports.buildOwnerWhere = buildOwnerWhere;
