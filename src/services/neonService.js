import { neon } from '@neondatabase/serverless';

// Retrieve database URL from Vite env or defined process.env
const DATABASE_URL = 
  import.meta.env?.VITE_DATABASE_URL || 
  process.env?.DATABASE_URL || 
  '';

export const isNeonConfigured = Boolean(DATABASE_URL);

let sqlClient = null;

export function getNeonSql() {
  if (!DATABASE_URL) {
    console.warn('[Neon] No DATABASE_URL configured.');
    return null;
  }
  if (!sqlClient) {
    sqlClient = neon(DATABASE_URL);
  }
  return sqlClient;
}

/**
 * Health check: tests live connection to Neon Lakebase Postgres
 */
export async function checkNeonConnection() {
  const sql = getNeonSql();
  if (!sql) {
    return {
      connected: false,
      error: 'DATABASE_URL is not set',
      branch: import.meta.env?.VITE_NEON_BRANCH || process.env?.NEON_BRANCH || 'unknown',
    };
  }

  const start = performance.now();
  try {
    const rows = await sql`
      SELECT 
        1 as ping,
        NOW() as server_time,
        current_database() as database_name,
        version() as pg_version,
        (SELECT COUNT(*)::int FROM products) as products_count,
        (SELECT COUNT(*)::int FROM categories) as categories_count,
        (SELECT COUNT(*)::int FROM orders) as orders_count,
        (SELECT COUNT(*)::int FROM inquiries) as inquiries_count
    `;
    const latencyMs = Math.round(performance.now() - start);

    return {
      connected: true,
      latencyMs,
      branch: import.meta.env?.VITE_NEON_BRANCH || process.env?.NEON_BRANCH || 'production',
      database: rows[0]?.database_name,
      serverTime: rows[0]?.server_time,
      version: rows[0]?.pg_version,
      stats: {
        products: rows[0]?.products_count ?? 0,
        categories: rows[0]?.categories_count ?? 0,
        orders: rows[0]?.orders_count ?? 0,
        inquiries: rows[0]?.inquiries_count ?? 0,
      }
    };
  } catch (error) {
    console.error('[Neon] Connection check failed:', error);
    return {
      connected: false,
      error: error.message || 'Failed to query Neon Postgres',
      branch: import.meta.env?.VITE_NEON_BRANCH || process.env?.NEON_BRANCH || 'production',
    };
  }
}

/**
 * Fetch all products from Neon Postgres
 */
export async function fetchProductsFromNeon() {
  const sql = getNeonSql();
  if (!sql) return null;

  try {
    const rows = await sql`SELECT * FROM products ORDER BY id ASC`;
    return rows.map(r => ({
      id: r.id,
      name: r.name,
      category: r.category,
      categoryName: r.category_name,
      room: r.room,
      price: Number(r.price),
      originalPrice: Number(r.original_price || r.price),
      discount: Number(r.discount || 0),
      rating: Number(r.rating || 4.8),
      reviewCount: Number(r.review_count || 0),
      badge: r.badge,
      material: r.material,
      finish: r.finish,
      dimensions: r.dimensions,
      weight: r.weight,
      warranty: r.warranty,
      deliveryDays: Number(r.delivery_days || 3),
      inStock: Boolean(r.in_stock),
      images: typeof r.images === 'string' ? JSON.parse(r.images) : (r.images || []),
      description: r.description,
      highlights: typeof r.highlights === 'string' ? JSON.parse(r.highlights) : (r.highlights || []),
      features: typeof r.features === 'string' ? JSON.parse(r.features) : (r.features || {})
    }));
  } catch (err) {
    console.error('[Neon] Failed to fetch products from Postgres:', err);
    return null;
  }
}

/**
 * Persist an order into Neon Postgres
 */
export async function saveOrderToNeon(order) {
  const sql = getNeonSql();
  if (!sql) return false;

  try {
    await sql`
      INSERT INTO orders (
        id,
        customer_name,
        customer_email,
        customer_phone,
        items,
        total_amount,
        status,
        shipping_address,
        payment_method,
        created_at
      ) VALUES (
        ${order.id},
        ${order.customerName || order.customer?.name || 'Valued Customer'},
        ${order.customerEmail || order.customer?.email || 'customer@example.com'},
        ${order.customerPhone || order.customer?.phone || ''},
        ${JSON.stringify(order.items || [])},
        ${Number(order.totalAmount || order.total || 0)},
        ${order.status || 'Pending'},
        ${JSON.stringify(order.shippingAddress || {})},
        ${order.paymentMethod || 'Prepaid UPI'},
        ${order.createdAt ? new Date(order.createdAt) : new Date()}
      )
      ON CONFLICT (id) DO UPDATE SET
        status = EXCLUDED.status,
        total_amount = EXCLUDED.total_amount;
    `;
    console.log(`[Neon] Successfully stored order ${order.id} in Postgres!`);
    return true;
  } catch (err) {
    console.error(`[Neon] Failed to save order ${order.id}:`, err);
    return false;
  }
}

/**
 * Save customer contact message / inquiry into Neon Postgres
 */
export async function saveInquiryToNeon(inquiry) {
  const sql = getNeonSql();
  if (!sql) return false;

  try {
    const res = await sql`
      INSERT INTO inquiries (
        name,
        email,
        phone,
        subject,
        message,
        status
      ) VALUES (
        ${inquiry.name},
        ${inquiry.email},
        ${inquiry.phone || ''},
        ${inquiry.subject || 'General Inquiry'},
        ${inquiry.message},
        'New'
      )
      RETURNING id, created_at;
    `;
    console.log(`[Neon] Stored contact inquiry #${res[0]?.id} in Postgres!`);
    return res[0];
  } catch (err) {
    console.error('[Neon] Failed to save contact inquiry:', err);
    return null;
  }
}

/**
 * Fetch orders from Neon Postgres
 */
export async function fetchOrdersFromNeon() {
  const sql = getNeonSql();
  if (!sql) return [];

  try {
    const rows = await sql`SELECT * FROM orders ORDER BY created_at DESC`;
    return rows.map(r => ({
      id: r.id,
      customerName: r.customer_name,
      customerEmail: r.customer_email,
      customerPhone: r.customer_phone,
      items: typeof r.items === 'string' ? JSON.parse(r.items) : (r.items || []),
      totalAmount: Number(r.total_amount),
      status: r.status,
      shippingAddress: typeof r.shipping_address === 'string' ? JSON.parse(r.shipping_address) : (r.shipping_address || {}),
      paymentMethod: r.payment_method,
      createdAt: r.created_at
    }));
  } catch (err) {
    console.error('[Neon] Failed to fetch orders from Postgres:', err);
    return [];
  }
}

/**
 * Fetch contact inquiries from Neon Postgres
 */
export async function fetchInquiriesFromNeon() {
  const sql = getNeonSql();
  if (!sql) return [];

  try {
    const rows = await sql`SELECT * FROM inquiries ORDER BY created_at DESC`;
    return rows;
  } catch (err) {
    console.error('[Neon] Failed to fetch inquiries from Postgres:', err);
    return [];
  }
}

/**
 * Fetch all categories permanently stored in Neon Postgres
 */
export async function fetchCategoriesFromNeon() {
  const sql = getNeonSql();
  if (!sql) return null;

  try {
    const rows = await sql`SELECT * FROM categories ORDER BY created_at ASC`;
    return rows.map(r => ({
      id: r.id,
      slug: r.slug,
      name: r.name,
      shortName: r.short_name || r.name,
      tagline: r.tagline || '',
      image: r.image || '',
      itemCount: Number(r.item_count || 0),
      subcategories: typeof r.subcategories === 'string' ? JSON.parse(r.subcategories) : (r.subcategories || []),
      status: r.status || 'Active',
      createdAt: r.created_at
    }));
  } catch (err) {
    console.error('[Neon] Failed to fetch categories from Postgres:', err);
    return null;
  }
}

/**
 * Save or update a category permanently in Neon Postgres
 */
export async function saveCategoryToNeon(cat) {
  const sql = getNeonSql();
  if (!sql) return false;

  try {
    await sql`
      INSERT INTO categories (
        id, slug, name, short_name, tagline, image, item_count, subcategories, status
      ) VALUES (
        ${cat.id},
        ${cat.slug},
        ${cat.name},
        ${cat.shortName || cat.name},
        ${cat.tagline || ''},
        ${cat.image || ''},
        ${Number(cat.itemCount || 0)},
        ${JSON.stringify(cat.subcategories || [])},
        ${cat.status || 'Active'}
      )
      ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        slug = EXCLUDED.slug,
        short_name = EXCLUDED.short_name,
        tagline = EXCLUDED.tagline,
        image = EXCLUDED.image,
        item_count = EXCLUDED.item_count,
        subcategories = EXCLUDED.subcategories,
        status = EXCLUDED.status;
    `;
    console.log(`[Neon] Permanently saved category "${cat.name}" in Postgres!`);
    return true;
  } catch (err) {
    console.error(`[Neon] Failed to save category ${cat.id}:`, err);
    return false;
  }
}

/**
 * Delete a category permanently from Neon Postgres
 */
export async function deleteCategoryFromNeon(id) {
  const sql = getNeonSql();
  if (!sql) return false;

  try {
    await sql`DELETE FROM categories WHERE id = ${id}`;
    console.log(`[Neon] Permanently deleted category "${id}" from Postgres!`);
    return true;
  } catch (err) {
    console.error(`[Neon] Failed to delete category ${id}:`, err);
    return false;
  }
}

let materialsTablePromise = null;

/**
 * Ensure wood_materials table exists in Neon Postgres
 */
async function ensureMaterialsTable(sql) {
  if (!materialsTablePromise) {
    materialsTablePromise = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS wood_materials (
          id VARCHAR(128) PRIMARY KEY,
          category VARCHAR(32) NOT NULL,
          name TEXT NOT NULL,
          spec TEXT DEFAULT '',
          description TEXT DEFAULT '',
          image TEXT DEFAULT '',
          status VARCHAR(32) DEFAULT 'Active',
          show_in_hero BOOLEAN DEFAULT true,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );
      `;
      await sql`
        ALTER TABLE wood_materials ADD COLUMN IF NOT EXISTS image TEXT DEFAULT '';
      `;
    })().catch(err => {
      materialsTablePromise = null;
      throw err;
    });
  }
  return materialsTablePromise;
}

/**
 * Fetch all wood materials (Timber, MDF, Veneer, Ply) stored in Neon Postgres
 */
export async function fetchMaterialsFromNeon() {
  const sql = getNeonSql();
  if (!sql) return null;

  try {
    await ensureMaterialsTable(sql);
    const rows = await sql`SELECT * FROM wood_materials ORDER BY created_at ASC`;
    return rows.map(r => ({
      id: r.id,
      category: r.category,
      name: r.name,
      spec: r.spec || '',
      description: r.description || '',
      image: r.image || '',
      status: r.status || 'Active',
      showInHero: r.show_in_hero !== false,
      createdAt: r.created_at
    }));
  } catch (err) {
    console.error('[Neon] Failed to fetch wood materials from Postgres:', err);
    return null;
  }
}

/**
 * Save or update a wood material item permanently in Neon Postgres
 */
export async function saveMaterialToNeon(mat) {
  const sql = getNeonSql();
  if (!sql) return false;

  try {
    await ensureMaterialsTable(sql);
    await sql`
      INSERT INTO wood_materials (
        id, category, name, spec, description, image, status, show_in_hero
      ) VALUES (
        ${mat.id},
        ${mat.category},
        ${mat.name},
        ${mat.spec || ''},
        ${mat.description || ''},
        ${mat.image || ''},
        ${mat.status || 'Active'},
        ${mat.showInHero !== false}
      )
      ON CONFLICT (id) DO UPDATE SET
        category = EXCLUDED.category,
        name = EXCLUDED.name,
        spec = EXCLUDED.spec,
        description = EXCLUDED.description,
        image = EXCLUDED.image,
        status = EXCLUDED.status,
        show_in_hero = EXCLUDED.show_in_hero;
    `;
    console.log(`[Neon] Permanently saved material "${mat.name}" (${mat.category}) in Postgres!`);
    return true;
  } catch (err) {
    console.error(`[Neon] Failed to save material ${mat.id}:`, err);
    return false;
  }
}

/**
 * Delete a wood material item permanently from Neon Postgres
 */
export async function deleteMaterialFromNeon(id) {
  const sql = getNeonSql();
  if (!sql) return false;

  try {
    await ensureMaterialsTable(sql);
    await sql`DELETE FROM wood_materials WHERE id = ${id}`;
    console.log(`[Neon] Permanently deleted material "${id}" from Postgres!`);
    return true;
  } catch (err) {
    console.error(`[Neon] Failed to delete material ${id}:`, err);
    return false;
  }
}
