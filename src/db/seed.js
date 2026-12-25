const bcrypt = require('bcryptjs');

const CATEGORIES = [
  {
    name: 'Oversized T-Shirts',
    slug: 'oversized-t-shirts',
    description: 'Drop-shoulder 280 GSM heavyweight cotton silhouettes engineered for effortless drape.',
    image_url: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=900&q=80'
  },
  {
    name: 'Classic T-Shirts',
    slug: 'classic-t-shirts',
    description: 'Tailored everyday essentials crafted from 100% combed ringspun organic cotton.',
    image_url: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80'
  },
  {
    name: 'Graphic T-Shirts',
    slug: 'graphic-t-shirts',
    description: 'Limited-run editorial prints, typography art, and architectural street graphics.',
    image_url: '/images/graphic-male.jpg'
  },
  {
    name: 'Anime T-Shirts',
    slug: 'anime-t-shirts',
    description: 'High-definition DTF manga panels and Tokyo-inspired monochrome illustrations.',
    image_url: 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=900&q=80'
  },
  {
    name: 'Minimalist T-Shirts',
    slug: 'minimalist-t-shirts',
    description: 'Refined tonal embroidery, micro-logos, and neutral sand & obsidian palettes.',
    image_url: 'https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=900&q=80'
  },
  {
    name: 'Couple T-Shirts',
    slug: 'couple-t-shirts',
    description: 'Coordinated twin-set tees designed for shared stories and complementary styling.',
    image_url: '/images/hero-male.jpg'
  }
];

const PRODUCTS = [
  {
    categorySlug: 'oversized-t-shirts',
    name: 'Atelier Heavyweight Boxy Tee',
    slug: 'atelier-heavyweight-boxy-tee',
    description: 'Cut from 280 GSM French terry cotton with a structured rib collar and relaxed drop-shoulder fit. Built to hold its architectural silhouette wash after wash.',
    price: 44.00,
    compare_at_price: 58.00,
    image_url: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=900&q=80',
    available_sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    available_colors: ['#111111', '#EAE3D5', '#FFFFFF', '#3D3834'],
    stock: 42,
    is_featured: 1,
    is_bestseller: 1
  },
  {
    categorySlug: 'oversized-t-shirts',
    name: 'Sandstone Drop-Shoulder Tee',
    slug: 'sandstone-drop-shoulder-tee',
    description: 'Garment-dyed warm beige oversized tee with a velvety peach-skin finish and subtle tonal chest stitch.',
    price: 42.00,
    compare_at_price: 52.00,
    image_url: 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=900&q=80',
    available_sizes: ['S', 'M', 'L', 'XL'],
    available_colors: ['#D6C7B2', '#111111', '#F5F1EA'],
    stock: 35,
    is_featured: 1,
    is_bestseller: 0
  },
  {
    categorySlug: 'classic-t-shirts',
    name: 'Signature Crewneck Essential',
    slug: 'signature-crewneck-essential',
    description: 'Our foundational 210 GSM Supima cotton crewneck. Breathable, tailored through the chest, and pre-shrunk for a reliable everyday fit.',
    price: 32.00,
    compare_at_price: null,
    image_url: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80',
    available_sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    available_colors: ['#FFFFFF', '#111111', '#D6C7B2', '#525252'],
    stock: 80,
    is_featured: 1,
    is_bestseller: 1
  },
  {
    categorySlug: 'classic-t-shirts',
    name: 'Obsidian Tailored Fit Tee',
    slug: 'obsidian-tailored-fit-tee',
    description: 'Deep jet-black classic tee with enzyme-washed softness and reinforced shoulder taping for lasting structure.',
    price: 34.00,
    compare_at_price: 40.00,
    image_url: 'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&w=900&q=80',
    available_sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    available_colors: ['#111111', '#2B2B2B', '#FFFFFF'],
    stock: 60,
    is_featured: 0,
    is_bestseller: 1
  },
  {
    categorySlug: 'graphic-t-shirts',
    name: 'Bauhaus Form & Line Print Tee',
    slug: 'bauhaus-form-line-print-tee',
    description: 'Editorial geometric back-print inspired by modernist architecture, screen-printed with water-based inks on 240 GSM organic jersey.',
    price: 46.00,
    compare_at_price: 55.00,
    image_url: '/images/graphic-male.jpg',
    available_sizes: ['S', 'M', 'L', 'XL'],
    available_colors: ['#FFFFFF', '#111111', '#EAE3D5'],
    stock: 28,
    is_featured: 1,
    is_bestseller: 1
  },
  {
    categorySlug: 'graphic-t-shirts',
    name: 'Nocturne Studio Typography Tee',
    slug: 'nocturne-studio-typography-tee',
    description: 'High-contrast serif typography across the back with a crisp front emblem. Designed for gallery nights and city streets.',
    price: 45.00,
    compare_at_price: null,
    image_url: 'https://images.unsplash.com/photo-1503341504253-dff4815485f1?auto=format&fit=crop&w=900&q=80',
    available_sizes: ['M', 'L', 'XL', 'XXL'],
    available_colors: ['#111111', '#D6C7B2'],
    stock: 30,
    is_featured: 0,
    is_bestseller: 0
  },
  {
    categorySlug: 'anime-t-shirts',
    name: 'Neo-Tokyo Ronin Ink Tee',
    slug: 'neo-tokyo-ronin-ink-tee',
    description: 'Crisp monochrome manga panel illustration with subtle crimson seal accent. Printed using ultra-fine DTF ink for zero cracking.',
    price: 48.00,
    compare_at_price: 60.00,
    image_url: 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=900&q=80',
    available_sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    available_colors: ['#111111', '#FFFFFF', '#EAE3D5'],
    stock: 25,
    is_featured: 1,
    is_bestseller: 1
  },
  {
    categorySlug: 'anime-t-shirts',
    name: 'Cyberpunk Shibuya Sketch Tee',
    slug: 'cyberpunk-shibuya-sketch-tee',
    description: 'Hand-drawn architectural skyline and anime character study on heavyweight washed cotton.',
    price: 49.00,
    compare_at_price: null,
    image_url: 'https://images.unsplash.com/photo-1527719327859-c6ce80353573?auto=format&fit=crop&w=900&q=80',
    available_sizes: ['S', 'M', 'L', 'XL'],
    available_colors: ['#111111', '#EAE3D5'],
    stock: 19,
    is_featured: 0,
    is_bestseller: 0
  },
  {
    categorySlug: 'minimalist-t-shirts',
    name: 'Monogram Micro-Stitch Tee',
    slug: 'monogram-micro-stitch-tee',
    description: 'Understated luxury in pure ivory-beige cotton with a 12mm tonal Aself-Craft monogram at the left chest.',
    price: 38.00,
    compare_at_price: 46.00,
    image_url: 'https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=900&q=80',
    available_sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    available_colors: ['#EAE3D5', '#FFFFFF', '#111111'],
    stock: 55,
    is_featured: 1,
    is_bestseller: 0
  },
  {
    categorySlug: 'minimalist-t-shirts',
    name: 'Raw Seam Linen-Cotton Tee',
    slug: 'raw-seam-linen-cotton-tee',
    description: 'Airy 70% organic cotton, 30% Belgian linen blend with subtle reverse shoulder seams and matte drape.',
    price: 44.00,
    compare_at_price: null,
    image_url: 'https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?auto=format&fit=crop&w=900&q=80',
    available_sizes: ['S', 'M', 'L', 'XL'],
    available_colors: ['#D6C7B2', '#FFFFFF', '#3D3834'],
    stock: 34,
    is_featured: 0,
    is_bestseller: 0
  },
  {
    categorySlug: 'couple-t-shirts',
    name: 'Yin & Yang Atelier Duo Set',
    slug: 'yin-yang-atelier-duo-set',
    description: 'Coordinated minimal line-art graphic tees sold as a balanced pair—one in obsidian, one in warm alabaster.',
    price: 72.00,
    compare_at_price: 88.00,
    image_url: '/images/hero-male.jpg',
    available_sizes: ['S', 'M', 'L', 'XL'],
    available_colors: ['#111111', '#EAE3D5', '#FFFFFF'],
    stock: 22,
    is_featured: 1,
    is_bestseller: 1
  },
  {
    categorySlug: 'couple-t-shirts',
    name: 'Constellation Twin-Script Tees',
    slug: 'constellation-twin-script-tees',
    description: 'Matching minimalist coordinates & celestial script tees crafted in 240 GSM combed cotton.',
    price: 68.00,
    compare_at_price: null,
    image_url: 'https://images.unsplash.com/photo-1503341733017-1901578f9f1e?auto=format&fit=crop&w=900&q=80',
    available_sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    available_colors: ['#EAE3D5', '#111111'],
    stock: 26,
    is_featured: 0,
    is_bestseller: 0
  }
];

async function seedDatabase(dbAdapter) {
  const db = dbAdapter || require('./index');

  const existingCat = await db.get('SELECT COUNT(*) as count FROM categories');
  if (Number(existingCat?.count || 0) === 0) {
    const categoryIdMap = {};
    for (const cat of CATEGORIES) {
      const res = await db.run(
        'INSERT INTO categories (name, slug, description, image_url) VALUES (?, ?, ?, ?)',
        [cat.name, cat.slug, cat.description, cat.image_url]
      );
      categoryIdMap[cat.slug] = res.lastInsertRowid;
    }

    for (const prod of PRODUCTS) {
      const categoryId = categoryIdMap[prod.categorySlug];
      const res = await db.run(
        `INSERT INTO products (
          category_id, name, slug, description, price, compare_at_price,
          image_url, available_sizes, available_colors, stock,
          is_featured, is_bestseller, rating_avg, review_count
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          categoryId,
          prod.name,
          prod.slug,
          prod.description,
          prod.price,
          prod.compare_at_price,
          prod.image_url,
          JSON.stringify(prod.available_sizes),
          JSON.stringify(prod.available_colors),
          prod.stock,
          prod.is_featured,
          prod.is_bestseller,
          4.9,
          2
        ]
      );

      await db.run(
        'INSERT INTO reviews (product_id, author_name, rating, comment) VALUES (?, ?, ?, ?)',
        [res.lastInsertRowid, 'Elena Vance', 5, 'The fabric weight feels genuinely luxury and the print is razor sharp.']
      );
      await db.run(
        'INSERT INTO reviews (product_id, author_name, rating, comment) VALUES (?, ?, ?, ?)',
        [res.lastInsertRowid, 'Marcus Chen', 5, 'Perfect boxy drape. Easily my favorite tee in rotation.']
      );
    }
  }

  const adminEmail = process.env.ADMIN_EMAIL || 'admin@aselfcraft.com';
  const existingAdmin = await db.get('SELECT id FROM admins WHERE email = ?', [adminEmail]);
  if (!existingAdmin) {
    const adminPass = process.env.ADMIN_PASSWORD || 'Admin@123456';
    const hash = await bcrypt.hash(adminPass, 10);
    await db.run(
      'INSERT INTO admins (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
      [process.env.ADMIN_NAME || 'Aself-Craft Admin', adminEmail, hash, 'superadmin']
    );
  }

  const demoEmail = 'alex@example.com';
  const existingUser = await db.get('SELECT id FROM users WHERE email = ?', [demoEmail]);
  if (!existingUser) {
    const hash = await bcrypt.hash('Customer@123', 10);
    await db.run(
      'INSERT INTO users (name, email, password_hash, phone, address) VALUES (?, ?, ?, ?, ?)',
      ['Alex Mercer', demoEmail, hash, '+1 (555) 234-8910', '742 Mercer Street, Apt 4B, New York, NY 10012']
    );
  }
}

module.exports = { seedDatabase };

if (require.main === module) {
  require('dotenv').config();
  const db = require('./index');
  db.initDb()
    .then(() => {
      console.log('Database initialized and seeded successfully.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Database seed failed:', err);
      process.exit(1);
    });
}
