-- Liquido PostgreSQL Schema (Neon / PostgreSQL 18)
-- Derived from: full codebase Firestore audit & sdlc/firebase-to-postgres-migration/spec.md
-- Strictly additive & idempotent DDL: uses IF NOT EXISTS only (no DROP/TRUNCATE).
-- Preserves all Firestore document IDs and variant UUIDs via TEXT primary keys.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Admin users (replaces Firebase Auth for admin login)
CREATE TABLE IF NOT EXISTS admin_users (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  email TEXT NOT NULL CHECK (email = LOWER(BTRIM(email))),
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_admin_users_email_lower
  ON admin_users (LOWER(email));

-- 2. Categories (replaces Firestore `categories`)
CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Category options (replaces Firestore subcollection `categories/{id}/options`)
CREATE TABLE IF NOT EXISTS category_options (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  is_visible BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (category_id, id)
);
CREATE INDEX IF NOT EXISTS idx_category_options_category_id
  ON category_options(category_id);

-- 4. Products (replaces Firestore `products`)
-- Composite FK (category_id, option_id) guarantees an option can never belong to another category.
CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name TEXT NOT NULL,
  category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
  option_id TEXT,
  category_name_snapshot TEXT,
  option_name_snapshot TEXT,
  image_public_id TEXT,
  image_secure_url TEXT,
  is_visible BOOLEAN NOT NULL DEFAULT TRUE,
  min_order_qty INTEGER NOT NULL DEFAULT 1 CHECK (min_order_qty >= 1),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT fk_products_category_option
    FOREIGN KEY (category_id, option_id)
    REFERENCES category_options(category_id, id)
    ON DELETE SET NULL (option_id)
);
CREATE INDEX IF NOT EXISTS idx_products_category_id
  ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_option_id
  ON products(option_id);
CREATE INDEX IF NOT EXISTS idx_products_visible_name
  ON products(is_visible, name);

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS min_order_qty INTEGER NOT NULL DEFAULT 1 CHECK (min_order_qty >= 1);

-- 5. Product variants (normalized from Firestore `products.variants[]`)
CREATE TABLE IF NOT EXISTS product_variants (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  volume TEXT NOT NULL DEFAULT '',
  pack_size TEXT DEFAULT '',
  price NUMERIC(12, 2) NOT NULL CHECK (price >= 0),
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_product_variants_product_id
  ON product_variants(product_id);

-- 6. Delivery fees (replaces Firestore `deliveryFees`)
CREATE TABLE IF NOT EXISTS delivery_fees (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name TEXT NOT NULL UNIQUE,
  fees NUMERIC(12, 2) NOT NULL CHECK (fees >= 0),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Store orders (replaces Firestore `storesorders`)
-- `id` preserves the Firestore document ID; `order_code` preserves checkout's `Date.now().toString()`.
CREATE TABLE IF NOT EXISTS store_orders (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  order_code TEXT NOT NULL,
  total NUMERIC(12, 2) NOT NULL CHECK (total >= 0),
  ordered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  location TEXT NOT NULL,
  delivery_time TEXT NOT NULL,
  payment_method TEXT NOT NULL,
  client_name TEXT NOT NULL DEFAULT '',
  payment_status BOOLEAN NOT NULL DEFAULT FALSE,
  inventory_updated BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_store_orders_ordered_at
  ON store_orders(ordered_at DESC);
CREATE INDEX IF NOT EXISTS idx_store_orders_order_code
  ON store_orders(order_code);

-- 8. Store order items (normalized from Firestore `storesorders.items[]`)
-- Snapshot columns preserve historical order details even if products/variants are edited or deleted.
CREATE TABLE IF NOT EXISTS store_order_items (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  order_id TEXT NOT NULL REFERENCES store_orders(id) ON DELETE CASCADE,
  product_id TEXT REFERENCES products(id) ON DELETE SET NULL,
  variant_id TEXT REFERENCES product_variants(id) ON DELETE SET NULL,
  cart_item_id TEXT NOT NULL DEFAULT '',
  product_name TEXT NOT NULL,
  category_name_snapshot TEXT NOT NULL DEFAULT '',
  option_name_snapshot TEXT NOT NULL DEFAULT '',
  volume TEXT NOT NULL DEFAULT '',
  pack_size TEXT NOT NULL DEFAULT '',
  unit_price NUMERIC(12, 2) NOT NULL CHECK (unit_price >= 0),
  qty INTEGER NOT NULL CHECK (qty > 0),
  image_public_id TEXT,
  image_secure_url TEXT
);
CREATE INDEX IF NOT EXISTS idx_store_order_items_order_id
  ON store_order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_store_order_items_product_id
  ON store_order_items(product_id);
CREATE INDEX IF NOT EXISTS idx_store_order_items_variant_id
  ON store_order_items(variant_id);

-- 9. Bulk orders (replaces Firestore `bulkOrders`)
CREATE TABLE IF NOT EXISTS bulk_orders (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  event_type TEXT NOT NULL,
  event_date TEXT NOT NULL,
  setup_time TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL,
  guests TEXT NOT NULL DEFAULT '',
  drinks TEXT NOT NULL DEFAULT '',
  chilled_drinks BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT NOT NULL DEFAULT '',
  price NUMERIC(12, 2) DEFAULT 0 CHECK (price IS NULL OR price >= 0),
  paid BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'new',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_bulk_orders_created_at
  ON bulk_orders(created_at DESC);

-- 10. Inquiries (replaces Firestore `Inquiries`)
CREATE TABLE IF NOT EXISTS inquiries (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  type TEXT NOT NULL CHECK (type IN ('ContactMsg', 'FAQ')),
  name TEXT NOT NULL DEFAULT '',
  contact TEXT NOT NULL DEFAULT '',
  social TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL DEFAULT '',
  question TEXT NOT NULL DEFAULT '',
  answer TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'read')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_inquiries_created_at
  ON inquiries(created_at DESC);

-- 11. Testimonials (replaces Firestore `testimonials`)
CREATE TABLE IF NOT EXISTS testimonials (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  review TEXT NOT NULL,
  approved BOOLEAN NOT NULL DEFAULT FALSE,
  is_visible BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_testimonials_visible
  ON testimonials(approved, is_visible, created_at DESC);

-- 12. FAQs (replaces Firestore `faqs`)
CREATE TABLE IF NOT EXISTS faqs (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. Site configuration blobs (replaces `store_info/settings`, `home_info`, `about_info`)
CREATE TABLE IF NOT EXISTS site_config (
  key TEXT PRIMARY KEY,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. Trusted adverts (replaces subcollection `store_info/adverts/trusted`)
CREATE TABLE IF NOT EXISTS trusted_adverts (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  public_id TEXT NOT NULL,
  secure_url TEXT NOT NULL,
  original_filename TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_trusted_adverts_created_at
  ON trusted_adverts(created_at ASC);

-- 15. Migration audit log
CREATE TABLE IF NOT EXISTS migration_log (
  id SERIAL PRIMARY KEY,
  run_id TEXT NOT NULL,
  collection_name TEXT NOT NULL,
  source_count INTEGER NOT NULL,
  inserted_count INTEGER NOT NULL,
  skipped_count INTEGER NOT NULL,
  error_count INTEGER NOT NULL DEFAULT 0,
  notes JSONB NOT NULL DEFAULT '{}'::jsonb,
  migrated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 16. RBAC roles
CREATE TABLE IF NOT EXISTS roles (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name TEXT NOT NULL CHECK (BTRIM(name) <> ''),
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  is_system BOOLEAN NOT NULL DEFAULT FALSE,
  is_super_admin BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_roles_name_lower
  ON roles (LOWER(BTRIM(name)));

-- 17. RBAC role permissions
CREATE TABLE IF NOT EXISTS role_permissions (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  role_id TEXT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  module_key TEXT NOT NULL,
  action_key TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (role_id, module_key, action_key)
);
CREATE INDEX IF NOT EXISTS idx_role_permissions_role_id
  ON role_permissions(role_id);

-- Additive RBAC extensions on admin_users (safe to run repeatedly)
ALTER TABLE admin_users
  ADD COLUMN IF NOT EXISTS role_id TEXT REFERENCES roles(id) ON DELETE SET NULL;
ALTER TABLE admin_users
  ADD COLUMN IF NOT EXISTS is_super_admin BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE admin_users
  ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMPTZ;
CREATE INDEX IF NOT EXISTS idx_admin_users_role_id
  ON admin_users(role_id);

-- 18. Admin audit trail
CREATE TABLE IF NOT EXISTS admin_audit_logs (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  actor_user_id TEXT REFERENCES admin_users(id) ON DELETE SET NULL,
  actor_email TEXT NOT NULL DEFAULT '',
  actor_name TEXT NOT NULL DEFAULT '',
  module_key TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT,
  target_label TEXT NOT NULL DEFAULT '',
  previous_value JSONB,
  new_value JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_created_at
  ON admin_audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_module_key
  ON admin_audit_logs(module_key);
CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_actor_user_id
  ON admin_audit_logs(actor_user_id);

-- Additive store_orders fulfillment status extension
ALTER TABLE store_orders
  ADD COLUMN IF NOT EXISTS order_status TEXT;
