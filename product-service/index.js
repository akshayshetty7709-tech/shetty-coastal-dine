const express = require('express');
const db = require('./db');

const app = express();
app.use(express.json());

const ah = (fn) => (req, res, next) => fn(req, res).catch(next);
const httpError = (status, message) => Object.assign(new Error(message), { status });
const intParam = (v) => (/^\d{1,9}$/.test(String(v)) ? Number(v) : null);

// The menu is grouped by course. `type` is the kind of dish inside a course.
const CATEGORIES = ['soups', 'starters', 'seafood', 'ghee-roast', 'main-course', 'biryani-rice', 'breads-dosa', 'desserts-drinks'];
const DIETS = ['veg', 'non-veg', 'egg'];

// The choice shown on a dish page. It does not change the price (the cart stores it as "size").
const SPICE = ['Mild', 'Medium', 'Spicy'];
const REG = ['Regular'];

// Portions available per day, by course (a few dishes override this below).
const STOCK = { soups: 60, starters: 50, seafood: 30, 'ghee-roast': 40, 'main-course': 60, 'biryani-rice': 50, 'breads-dosa': 100, 'desserts-drinks': 80 };

// name, category, type, diet, kitchen, mrp, price, options, [stock]
const SEED = [
  // ---- Soups ----
  ['Tomato Basil Soup', 'soups', 'veg-soups', 'veg', 'Soup Bar', 129, 99, REG],
  ['Sweet Corn Vegetable Soup', 'soups', 'veg-soups', 'veg', 'Soup Bar', 129, 109, REG],
  ['Hot and Sour Vegetable Soup', 'soups', 'veg-soups', 'veg', 'Soup Bar', 149, 119, SPICE],
  ['Cream of Mushroom Soup', 'soups', 'veg-soups', 'veg', 'Soup Bar', 169, 139, REG],
  ['Veg Manchow Soup', 'soups', 'veg-soups', 'veg', 'Soup Bar', 149, 129, SPICE],
  ['Chicken Sweet Corn Soup', 'soups', 'non-veg-soups', 'non-veg', 'Soup Bar', 169, 139, REG],
  ['Chicken Hot and Sour Soup', 'soups', 'non-veg-soups', 'non-veg', 'Soup Bar', 179, 149, SPICE],
  ['Chicken Manchow Soup', 'soups', 'non-veg-soups', 'non-veg', 'Soup Bar', 179, 149, SPICE],
  ['Mutton Paya Soup', 'soups', 'non-veg-soups', 'non-veg', 'Soup Bar', 249, 219, SPICE],
  ['Prawn Lemon Coriander Soup', 'soups', 'non-veg-soups', 'non-veg', 'Soup Bar', 229, 189, SPICE],
  ['Crab Meat Soup', 'soups', 'non-veg-soups', 'non-veg', 'Soup Bar', 269, 229, REG],
  ['Egg Drop Soup', 'soups', 'non-veg-soups', 'egg', 'Soup Bar', 139, 119, REG],
  // ---- Starters ----
  ['Gobi Manchurian Dry', 'starters', 'veg-starters', 'veg', 'Tandoor House', 199, 169, SPICE],
  ['Paneer Tikka', 'starters', 'veg-starters', 'veg', 'Tandoor House', 289, 249, SPICE],
  ['Crispy Corn', 'starters', 'veg-starters', 'veg', 'Tandoor House', 189, 169, SPICE],
  ['Hara Bhara Kebab', 'starters', 'veg-starters', 'veg', 'Tandoor House', 219, 189, SPICE],
  ['Mushroom Pepper Fry', 'starters', 'veg-starters', 'veg', 'Tandoor House', 229, 199, SPICE],
  ['Veg Spring Rolls', 'starters', 'veg-starters', 'veg', 'Tandoor House', 179, 159, REG],
  ['Paneer 65', 'starters', 'veg-starters', 'veg', 'Tandoor House', 259, 229, SPICE],
  ['Baby Corn Chilli', 'starters', 'veg-starters', 'veg', 'Tandoor House', 209, 179, SPICE],
  ['Chicken 65', 'starters', 'chicken-starters', 'non-veg', 'Tandoor House', 249, 219, SPICE],
  ['Chicken Tikka', 'starters', 'chicken-starters', 'non-veg', 'Tandoor House', 299, 269, SPICE],
  ['Tandoori Chicken (Half)', 'starters', 'chicken-starters', 'non-veg', 'Tandoor House', 329, 299, SPICE],
  ['Chicken Lollipop', 'starters', 'chicken-starters', 'non-veg', 'Tandoor House', 279, 249, SPICE],
  ['Pepper Chicken Dry', 'starters', 'chicken-starters', 'non-veg', 'Tandoor House', 269, 239, SPICE],
  ['Chicken Malai Tikka', 'starters', 'chicken-starters', 'non-veg', 'Tandoor House', 319, 289, REG],
  ['Mutton Seekh Kebab', 'starters', 'mutton-starters', 'non-veg', 'Tandoor House', 349, 319, SPICE],
  ['Mutton Pepper Fry', 'starters', 'mutton-starters', 'non-veg', 'Tandoor House', 399, 359, SPICE],
  ['Egg 65', 'starters', 'egg-starters', 'egg', 'Tandoor House', 179, 159, SPICE],
  ['Egg Bhurji Masala', 'starters', 'egg-starters', 'egg', 'Tandoor House', 169, 149, SPICE],
  ['Boiled Egg Pepper Fry', 'starters', 'egg-starters', 'egg', 'Tandoor House', 169, 149, SPICE],
  ['Egg Pakora', 'starters', 'egg-starters', 'egg', 'Tandoor House', 159, 139, SPICE],
  ['Egg Masala Omelette', 'starters', 'egg-starters', 'egg', 'Tandoor House', 149, 129, SPICE],
  // ---- Seafood: fish ----
  ['Pomfret Tawa Fry', 'seafood', 'fish', 'non-veg', 'Sea Catch', 599, 549, SPICE, 12],
  ['Surmai (Kingfish) Fry', 'seafood', 'fish', 'non-veg', 'Sea Catch', 549, 499, SPICE],
  ['Fish Tikka', 'seafood', 'fish', 'non-veg', 'Sea Catch', 379, 349, SPICE],
  ['Mangalorean Fish Curry', 'seafood', 'fish', 'non-veg', 'Sea Catch', 399, 349, SPICE],
  ['Bangda (Mackerel) Fry', 'seafood', 'fish', 'non-veg', 'Sea Catch', 349, 319, SPICE],
  ['Crispy Fish Fingers', 'seafood', 'fish', 'non-veg', 'Sea Catch', 329, 299, REG],
  ['Fish Pulimunchi', 'seafood', 'fish', 'non-veg', 'Sea Catch', 449, 399, SPICE],
  ['Anjal Rava Fry', 'seafood', 'fish', 'non-veg', 'Sea Catch', 599, 549, SPICE, 14],
  // ---- Seafood: prawns ----
  ['Prawn Koliwada', 'seafood', 'prawns', 'non-veg', 'Sea Catch', 449, 399, SPICE],
  ['Prawns Tawa Fry', 'seafood', 'prawns', 'non-veg', 'Sea Catch', 479, 429, SPICE],
  ['Prawn Masala Curry', 'seafood', 'prawns', 'non-veg', 'Sea Catch', 449, 399, SPICE],
  ['Butter Garlic Prawns', 'seafood', 'prawns', 'non-veg', 'Sea Catch', 499, 459, REG],
  ['Prawn Sukka', 'seafood', 'prawns', 'non-veg', 'Sea Catch', 469, 419, SPICE],
  ['Tiger Prawn Grill', 'seafood', 'prawns', 'non-veg', 'Sea Catch', 699, 649, SPICE, 6],
  // ---- Seafood: crab and squid ----
  ['Butter Pepper Garlic Crab', 'seafood', 'crab-squid', 'non-veg', 'Sea Catch', 649, 599, SPICE, 8],
  ['Crab Masala', 'seafood', 'crab-squid', 'non-veg', 'Sea Catch', 599, 549, SPICE],
  ['Calamari Rings', 'seafood', 'crab-squid', 'non-veg', 'Sea Catch', 349, 319, REG],
  // ---- Ghee roast ----
  ['Chicken Ghee Roast', 'ghee-roast', 'chicken-ghee-roast', 'non-veg', 'Ghee Roast Corner', 349, 299, SPICE],
  ['Mutton Ghee Roast', 'ghee-roast', 'mutton-ghee-roast', 'non-veg', 'Ghee Roast Corner', 479, 419, SPICE],
  ['Prawn Ghee Roast', 'ghee-roast', 'seafood-ghee-roast', 'non-veg', 'Ghee Roast Corner', 499, 449, SPICE],
  ['Fish Ghee Roast', 'ghee-roast', 'seafood-ghee-roast', 'non-veg', 'Ghee Roast Corner', 459, 419, SPICE],
  ['Crab Ghee Roast', 'ghee-roast', 'seafood-ghee-roast', 'non-veg', 'Ghee Roast Corner', 649, 599, SPICE, 7],
  ['Squid Ghee Roast', 'ghee-roast', 'seafood-ghee-roast', 'non-veg', 'Ghee Roast Corner', 429, 389, SPICE],
  ['Egg Ghee Roast', 'ghee-roast', 'egg-ghee-roast', 'egg', 'Ghee Roast Corner', 219, 189, SPICE],
  ['Boiled Egg Ghee Roast', 'ghee-roast', 'egg-ghee-roast', 'egg', 'Ghee Roast Corner', 229, 199, SPICE],
  ['Egg Bhurji Ghee Roast', 'ghee-roast', 'egg-ghee-roast', 'egg', 'Ghee Roast Corner', 239, 209, SPICE],
  ['Paneer Ghee Roast', 'ghee-roast', 'veg-ghee-roast', 'veg', 'Ghee Roast Corner', 299, 269, SPICE],
  ['Mushroom Ghee Roast', 'ghee-roast', 'veg-ghee-roast', 'veg', 'Ghee Roast Corner', 279, 249, SPICE],
  ['Gobi Ghee Roast', 'ghee-roast', 'veg-ghee-roast', 'veg', 'Ghee Roast Corner', 239, 209, SPICE],
  ['Baby Corn Ghee Roast', 'ghee-roast', 'veg-ghee-roast', 'veg', 'Ghee Roast Corner', 259, 229, SPICE],
  // ---- Main course ----
  ['Paneer Butter Masala', 'main-course', 'veg-curries', 'veg', 'Coastal Kitchen', 289, 259, SPICE],
  ['Kadai Paneer', 'main-course', 'veg-curries', 'veg', 'Coastal Kitchen', 289, 259, SPICE],
  ['Dal Tadka', 'main-course', 'veg-curries', 'veg', 'Coastal Kitchen', 179, 159, SPICE],
  ['Dal Makhani', 'main-course', 'veg-curries', 'veg', 'Coastal Kitchen', 219, 189, REG],
  ['Veg Kolhapuri', 'main-course', 'veg-curries', 'veg', 'Coastal Kitchen', 239, 209, SPICE],
  ['Mushroom Masala', 'main-course', 'veg-curries', 'veg', 'Coastal Kitchen', 239, 209, SPICE],
  ['Malai Kofta', 'main-course', 'veg-curries', 'veg', 'Coastal Kitchen', 259, 229, REG],
  ['Butter Chicken', 'main-course', 'chicken-curries', 'non-veg', 'Coastal Kitchen', 349, 319, REG],
  ['Chicken Chettinad', 'main-course', 'chicken-curries', 'non-veg', 'Coastal Kitchen', 349, 319, SPICE],
  ['Kundapur Chicken Curry', 'main-course', 'chicken-curries', 'non-veg', 'Coastal Kitchen', 329, 299, SPICE],
  ['Kori Gassi (Mangalorean Chicken Curry)', 'main-course', 'chicken-curries', 'non-veg', 'Coastal Kitchen', 349, 319, SPICE],
  ['Chicken Sukka', 'main-course', 'chicken-curries', 'non-veg', 'Coastal Kitchen', 339, 309, SPICE],
  ['Mutton Rogan Josh', 'main-course', 'mutton-curries', 'non-veg', 'Coastal Kitchen', 449, 419, SPICE],
  ['Mutton Sukka', 'main-course', 'mutton-curries', 'non-veg', 'Coastal Kitchen', 459, 419, SPICE],
  ['Egg Curry', 'main-course', 'egg-curries', 'egg', 'Coastal Kitchen', 199, 179, SPICE],
  ['Mangalorean Egg Curry', 'main-course', 'egg-curries', 'egg', 'Coastal Kitchen', 219, 189, SPICE],
  ['Egg Kheema Masala', 'main-course', 'egg-curries', 'egg', 'Coastal Kitchen', 229, 199, SPICE],
  ['Chettinad Egg Masala', 'main-course', 'egg-curries', 'egg', 'Coastal Kitchen', 219, 189, SPICE],
  // ---- Biryani and rice ----
  ['Veg Dum Biryani', 'biryani-rice', 'biryani', 'veg', 'Biryani House', 229, 199, SPICE],
  ['Paneer Biryani', 'biryani-rice', 'biryani', 'veg', 'Biryani House', 279, 249, SPICE],
  ['Chicken Dum Biryani', 'biryani-rice', 'biryani', 'non-veg', 'Biryani House', 329, 299, SPICE],
  ['Mutton Dum Biryani', 'biryani-rice', 'biryani', 'non-veg', 'Biryani House', 449, 419, SPICE],
  ['Prawn Biryani', 'biryani-rice', 'biryani', 'non-veg', 'Biryani House', 449, 399, SPICE],
  ['Fish Biryani', 'biryani-rice', 'biryani', 'non-veg', 'Biryani House', 399, 359, SPICE],
  ['Egg Biryani', 'biryani-rice', 'biryani', 'egg', 'Biryani House', 239, 209, SPICE],
  ['Family Pack Chicken Biryani (Serves 4)', 'biryani-rice', 'biryani', 'non-veg', 'Biryani House', 1199, 1049, SPICE, 20],
  ['Ghee Rice', 'biryani-rice', 'rice', 'veg', 'Biryani House', 159, 139, REG],
  ['Jeera Rice', 'biryani-rice', 'rice', 'veg', 'Biryani House', 149, 129, REG],
  ['Steamed Rice', 'biryani-rice', 'rice', 'veg', 'Biryani House', 99, 89, REG],
  ['Curd Rice', 'biryani-rice', 'rice', 'veg', 'Biryani House', 119, 99, REG],
  ['Veg Fried Rice', 'biryani-rice', 'rice', 'veg', 'Biryani House', 199, 169, SPICE],
  ['Chicken Fried Rice', 'biryani-rice', 'rice', 'non-veg', 'Biryani House', 249, 219, SPICE],
  ['Egg Fried Rice', 'biryani-rice', 'rice', 'egg', 'Biryani House', 219, 189, SPICE],
  ['Egg Dum Biryani', 'biryani-rice', 'biryani', 'egg', 'Biryani House', 249, 219, SPICE],
  // ---- Breads and dosa ----
  ['Neer Dosa (3 pieces)', 'breads-dosa', 'dosa-appam', 'veg', 'Dosa Station', 119, 99, REG],
  ['Ghee Roast Dosa', 'breads-dosa', 'dosa-appam', 'veg', 'Dosa Station', 149, 129, REG],
  ['Masala Dosa', 'breads-dosa', 'dosa-appam', 'veg', 'Dosa Station', 139, 119, REG],
  ['Set Dosa (3 pieces)', 'breads-dosa', 'dosa-appam', 'veg', 'Dosa Station', 119, 99, REG],
  ['Appam (3 pieces)', 'breads-dosa', 'dosa-appam', 'veg', 'Dosa Station', 119, 99, REG],
  ['Idli (3 pieces)', 'breads-dosa', 'dosa-appam', 'veg', 'Dosa Station', 99, 89, REG],
  ['Chicken Ghee Roast with Neer Dosa', 'breads-dosa', 'combos', 'non-veg', 'Dosa Station', 449, 399, SPICE],
  ['Butter Naan', 'breads-dosa', 'breads', 'veg', 'Tandoor House', 55, 49, REG, 150],
  ['Garlic Naan', 'breads-dosa', 'breads', 'veg', 'Tandoor House', 69, 59, REG, 150],
  ['Tandoori Roti', 'breads-dosa', 'breads', 'veg', 'Tandoor House', 29, 25, REG, 150],
  ['Malabar Parotta', 'breads-dosa', 'breads', 'veg', 'Dosa Station', 45, 39, REG, 150],
  ['Egg Dosa', 'breads-dosa', 'dosa-appam', 'egg', 'Dosa Station', 149, 129, SPICE],
  // ---- Desserts and drinks ----
  ['Gulab Jamun (2 pieces)', 'desserts-drinks', 'desserts', 'veg', 'Sweet Tooth', 99, 89, REG],
  ['Rasmalai (2 pieces)', 'desserts-drinks', 'desserts', 'veg', 'Sweet Tooth', 129, 119, REG],
  ['Mysore Pak', 'desserts-drinks', 'desserts', 'veg', 'Sweet Tooth', 109, 99, REG],
  ['Semiya Payasam', 'desserts-drinks', 'desserts', 'veg', 'Sweet Tooth', 99, 89, REG],
  ['Tender Coconut Ice Cream', 'desserts-drinks', 'desserts', 'veg', 'Sweet Tooth', 129, 109, REG],
  ['Hot Chocolate Brownie', 'desserts-drinks', 'desserts', 'egg', 'Sweet Tooth', 159, 139, REG],
  ['Fresh Lime Soda', 'desserts-drinks', 'drinks', 'veg', 'Sweet Tooth', 79, 69, REG],
  ['Sweet Lassi', 'desserts-drinks', 'drinks', 'veg', 'Sweet Tooth', 99, 89, REG],
  ['Mango Lassi', 'desserts-drinks', 'drinks', 'veg', 'Sweet Tooth', 119, 99, REG],
  ['Solkadhi (Kokum Cooler)', 'desserts-drinks', 'drinks', 'veg', 'Sweet Tooth', 89, 79, REG],
  ['Tender Coconut Water', 'desserts-drinks', 'drinks', 'veg', 'Sweet Tooth', 79, 69, REG],
  ['Filter Coffee', 'desserts-drinks', 'drinks', 'veg', 'Sweet Tooth', 69, 59, REG],
  ['Masala Chai', 'desserts-drinks', 'drinks', 'veg', 'Sweet Tooth', 49, 45, REG],
];

const SCHEMA = `
CREATE TABLE IF NOT EXISTS dishes (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  type TEXT NOT NULL,
  diet TEXT NOT NULL CHECK (diet IN ('veg', 'non-veg', 'egg')),
  kitchen TEXT NOT NULL,
  mrp INTEGER NOT NULL CHECK (mrp >= 0),
  price INTEGER NOT NULL CHECK (price > 0),
  sizes TEXT[] NOT NULL,
  stock INTEGER NOT NULL CHECK (stock >= 0),
  rating DOUBLE PRECISION NOT NULL DEFAULT 4.0,
  description TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS dishes_category_type_idx ON dishes (category, type);
CREATE TABLE IF NOT EXISTS dish_images (
  id SERIAL PRIMARY KEY,
  dish_id INTEGER NOT NULL REFERENCES dishes(id) ON DELETE CASCADE,
  position INTEGER NOT NULL DEFAULT 0,
  content_type TEXT NOT NULL,
  data BYTEA NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS dish_images_dish_idx ON dish_images (dish_id, position, id);
`;

const DIET_NOTE = { veg: 'Pure vegetarian.', 'non-veg': 'Non-vegetarian.', egg: 'Contains egg.' };
const describe = (name, kitchen, diet) => `${name}, cooked fresh to order by our ${kitchen}. ${DIET_NOTE[diet]}`;

async function seed() {
  const { rows } = await db.query('SELECT LOWER(name) AS lname FROM dishes');
  const existing = new Set(rows.map((r) => r.lname));
  for (let i = 0; i < SEED.length; i++) {
    const [name, category, type, diet, kitchen, mrp, price, options, stock] = SEED[i];
    if (existing.has(String(name).toLowerCase())) continue;
    await db.query(
      `INSERT INTO dishes (name, category, type, diet, kitchen, mrp, price, sizes, stock, rating, description)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [
        name, category, type, diet, kitchen, mrp, price, options, stock === undefined ? STOCK[category] : stock,
        Number((3.6 + ((i + 1) % 13) / 10).toFixed(1)),
        describe(name, kitchen, diet),
      ]
    );
    existing.add(String(name).toLowerCase());
  }
}

// Photos are stored in PostgreSQL and served by GET /images/:id.
// Products carry their photo URLs: `images` (all, main first) and `image` (the main one, or null).
const IMAGE_IDS_SQL = `COALESCE((SELECT json_agg(i.id ORDER BY i.position, i.id) FROM dish_images i WHERE i.dish_id = p.id), '[]'::json) AS image_ids`;
const MAX_IMAGES = 6;
const RAW_PHOTO = express.raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: '6mb' });

// Decide the real file type from the first bytes, never from what the client claims.
function sniffImage(b) {
  if (!Buffer.isBuffer(b) || b.length < 12) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP') return 'image/webp';
  return null;
}

const view = (p) => {
  const { image_ids: imageIds, ...rest } = p;
  const images = (imageIds || []).map((id) => `/images/${id}`);
  return {
    ...rest,
    images,
    image: images[0] || null,
    discountPercent: p.mrp > 0 ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0,
    inStock: p.stock > 0,
  };
};

app.get('/health', ah(async (_req, res) => {
  await db.query('SELECT 1');
  res.json({ service: 'product-service', status: 'ok' });
}));

// course -> list of dish types, e.g. { starters: ['veg-starters', ...], seafood: [...] }
app.get('/categories', ah(async (_req, res) => {
  const r = await db.query('SELECT category, array_agg(DISTINCT type ORDER BY type) AS types FROM dishes GROUP BY category ORDER BY category');
  res.json(Object.fromEntries(r.rows.map((row) => [row.category, row.types])));
}));

app.get('/products', ah(async (req, res) => {
  const { q, category, type, diet, kitchen, minPrice, maxPrice, sort } = req.query;
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 12));

  const where = [];
  const params = [];
  const add = (sql, value) => {
    params.push(value);
    where.push(sql.replace('?', `$${params.length}`));
  };
  if (category) add('category = ?', String(category));
  if (type) add('type = ?', String(type));
  if (diet) add('diet = ?', String(diet));
  if (kitchen) add('LOWER(kitchen) = LOWER(?)', String(kitchen));
  if (minPrice && Number.isFinite(Number(minPrice))) add('price >= ?', Number(minPrice));
  if (maxPrice && Number.isFinite(Number(maxPrice))) add('price <= ?', Number(maxPrice));
  if (q) add("(name || ' ' || kitchen || ' ' || type || ' ' || category || ' ' || description) ILIKE ?", `%${String(q)}%`);
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const orderBy = {
    price_asc: 'price ASC, id',
    price_desc: 'price DESC, id',
    discount: '(mrp - price)::float / NULLIF(mrp, 0) DESC, id',
    rating: 'rating DESC, id',
  }[sort] || 'id';

  const total = await db.query(`SELECT COUNT(*)::int AS n FROM dishes ${whereSql}`, params);
  const rows = await db.query(
    `SELECT p.*, ${IMAGE_IDS_SQL} FROM dishes p ${whereSql} ORDER BY ${orderBy} LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, (page - 1) * limit]
  );
  res.json({ total: total.rows[0].n, page, limit, items: rows.rows.map(view) });
}));

app.get('/products/:id', ah(async (req, res) => {
  const id = intParam(req.params.id);
  const r = id ? await db.query(`SELECT p.*, ${IMAGE_IDS_SQL} FROM dishes p WHERE p.id = $1`, [id]) : { rows: [] };
  if (!r.rows.length) throw httpError(404, 'dish not found');
  res.json(view(r.rows[0]));
}));

// Admin: add a dish
app.post('/products', ah(async (req, res) => {
  const { name, category, type, diet, kitchen = 'Shetty Coastal Dine', mrp, price, sizes = REG, stock = 0 } = req.body || {};
  const errors = [];
  if (!name) errors.push('name is required');
  if (!CATEGORIES.includes(category)) errors.push(`category must be one of ${CATEGORIES.join(', ')}`);
  if (!type) errors.push('type is required');
  if (!DIETS.includes(diet)) errors.push(`diet must be one of ${DIETS.join(', ')}`);
  if (!(Number(price) > 0)) errors.push('price must be positive');
  if (!(Number(mrp) >= Number(price))) errors.push('mrp must be >= price');
  if (!Array.isArray(sizes) || !sizes.length) errors.push('sizes must be a non-empty array');
  if (!Number.isInteger(stock) || stock < 0) errors.push('stock must be a non-negative integer');
  if (errors.length) return res.status(400).json({ error: 'invalid dish', details: errors });
  const r = await db.query(
    `INSERT INTO dishes (name, category, type, diet, kitchen, mrp, price, sizes, stock, rating, description)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 4.0, $10) RETURNING *`,
    [name, category, type, diet, kitchen, Math.round(Number(mrp)), Math.round(Number(price)), sizes.map(String), stock, describe(String(name), kitchen, diet)]
  );
  res.status(201).json(view(r.rows[0]));
}));

// Internal: used by order-service to hold / give back stock.
// The UPDATE is atomic, so two customers can never buy the last item at the same time.
app.post('/products/:id/reserve', ah(async (req, res) => {
  const id = intParam(req.params.id);
  const qty = Number(req.body && req.body.quantity);
  if (!Number.isInteger(qty) || qty < 1) throw httpError(400, 'quantity must be a positive integer');
  const r = id ? await db.query('UPDATE dishes SET stock = stock - $2 WHERE id = $1 AND stock >= $2 RETURNING id, stock', [id, qty]) : { rows: [] };
  if (r.rows.length) return res.json(r.rows[0]);
  const p = id ? await db.query('SELECT stock FROM dishes WHERE id = $1', [id]) : { rows: [] };
  if (!p.rows.length) throw httpError(404, 'dish not found');
  res.status(409).json({ error: 'insufficient stock', available: p.rows[0].stock });
}));

app.post('/products/:id/release', ah(async (req, res) => {
  const id = intParam(req.params.id);
  const qty = Number(req.body && req.body.quantity);
  if (!Number.isInteger(qty) || qty < 1) throw httpError(400, 'quantity must be a positive integer');
  const r = id ? await db.query('UPDATE dishes SET stock = stock + $2 WHERE id = $1 RETURNING id, stock', [id, qty]) : { rows: [] };
  if (!r.rows.length) throw httpError(404, 'dish not found');
  res.json(r.rows[0]);
}));

// ---------------------------------------------------------------- photos

// Admin: add a photo (the request body is the raw JPG, PNG or WebP file). The first photo is the main one.
app.post('/products/:id/images', RAW_PHOTO, ah(async (req, res) => {
  const id = intParam(req.params.id);
  const type = sniffImage(req.body);
  if (!type) throw httpError(415, 'send a JPG, PNG or WebP photo as the request body');
  const p = id ? await db.query('SELECT 1 FROM dishes WHERE id = $1', [id]) : { rows: [] };
  if (!p.rows.length) throw httpError(404, 'dish not found');
  const n = await db.query('SELECT COUNT(*)::int AS n FROM dish_images WHERE dish_id = $1', [id]);
  if (n.rows[0].n >= MAX_IMAGES) throw httpError(409, `a dish can have at most ${MAX_IMAGES} photos`);
  const r = await db.query(
    `INSERT INTO dish_images (dish_id, position, content_type, data)
     VALUES ($1, (SELECT COALESCE(MAX(position) + 1, 0) FROM dish_images WHERE dish_id = $1), $2, $3)
     RETURNING id, position`,
    [id, type, req.body]
  );
  res.status(201).json({ id: r.rows[0].id, url: `/images/${r.rows[0].id}`, position: r.rows[0].position, productId: id });
}));

// Public: the photo itself. A photo never changes once uploaded, so browsers may keep it for a year.
app.get('/images/:id', ah(async (req, res) => {
  const id = intParam(req.params.id);
  const r = id ? await db.query('SELECT content_type, data FROM dish_images WHERE id = $1', [id]) : { rows: [] };
  if (!r.rows.length) throw httpError(404, 'photo not found');
  res.set({
    'Content-Type': r.rows[0].content_type,
    'Cache-Control': 'public, max-age=31536000, immutable',
    'X-Content-Type-Options': 'nosniff',
  });
  res.send(r.rows[0].data);
}));

// Admin: delete a photo
app.delete('/images/:id', ah(async (req, res) => {
  const id = intParam(req.params.id);
  const r = id ? await db.query('DELETE FROM dish_images WHERE id = $1 RETURNING id', [id]) : { rows: [] };
  if (!r.rows.length) throw httpError(404, 'photo not found');
  res.json({ deleted: true });
}));

// Admin: make this photo the first (main) one of its product
app.post('/images/:id/main', ah(async (req, res) => {
  const id = intParam(req.params.id);
  const r = id
    ? await db.query(
      `UPDATE dish_images SET position = (
         SELECT COALESCE(MIN(position), 0) - 1 FROM dish_images
         WHERE dish_id = (SELECT dish_id FROM dish_images WHERE id = $1))
       WHERE id = $1 RETURNING id, dish_id AS "productId"`,
      [id]
    )
    : { rows: [] };
  if (!r.rows.length) throw httpError(404, 'photo not found');
  res.json({ id: r.rows[0].id, productId: r.rows[0].productId, main: true });
}));

app.use((err, _req, res, _next) => {
  if (!err.status) {
    console.error(err);
    return res.status(500).json({ error: 'internal server error' });
  }
  res.status(err.status).json({ error: err.message });
});

const port = process.env.PORT || 3003;
db.init(SCHEMA, seed)
  .then(() => app.listen(port, () => console.log(`product-service listening on ${port}`)))
  .catch((e) => {
    console.error('startup failed:', e);
    process.exit(1);
  });
