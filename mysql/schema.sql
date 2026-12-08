-- ============================================================
-- Habesha Buna — MySQL / MariaDB schema (XAMPP compatible)
-- Import via phpMyAdmin into a database named `habesha_buna`
-- (utf8mb4). Or simply start the app with DB_CLIENT=mysql —
-- these tables are created automatically on first run.
-- ============================================================

CREATE TABLE IF NOT EXISTS users (
  id varchar(36) PRIMARY KEY,
  name varchar(255) NOT NULL,
  email varchar(191) NOT NULL UNIQUE,
  password_hash varchar(255) NOT NULL,
  phone varchar(32) NOT NULL DEFAULT '',
  role varchar(16) NOT NULL DEFAULT 'customer',
  active tinyint(1) NOT NULL DEFAULT 1,
  created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sessions (
  id varchar(64) PRIMARY KEY,
  user_id varchar(36) NOT NULL,
  expires_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS password_resets (
  id varchar(36) PRIMARY KEY,
  user_id varchar(36) NOT NULL,
  expires_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  used tinyint(1) NOT NULL DEFAULT 0,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS product_categories (
  id varchar(36) PRIMARY KEY,
  name varchar(255) NOT NULL,
  name_am varchar(255) NOT NULL DEFAULT '',
  slug varchar(191) NOT NULL UNIQUE,
  description text NOT NULL DEFAULT (''),
  sort int NOT NULL DEFAULT 0,
  created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS products (
  id varchar(36) PRIMARY KEY,
  category_id varchar(36) NULL,
  name varchar(255) NOT NULL,
  name_am varchar(255) NOT NULL DEFAULT '',
  slug varchar(191) NOT NULL UNIQUE,
  description text NOT NULL DEFAULT (''),
  origin varchar(255) NOT NULL DEFAULT '',
  tasting_notes varchar(255) NOT NULL DEFAULT '',
  price int NOT NULL DEFAULT 0,
  image mediumtext NOT NULL DEFAULT (''),
  stock int NOT NULL DEFAULT 0,
  featured tinyint(1) NOT NULL DEFAULT 0,
  active tinyint(1) NOT NULL DEFAULT 1,
  options json NOT NULL DEFAULT ('{"weights":[],"roasts":[],"grinds":[],"sizes":[]}'),
  created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES product_categories(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ceremony_packages (
  id varchar(36) PRIMARY KEY,
  name varchar(255) NOT NULL,
  name_am varchar(255) NOT NULL DEFAULT '',
  slug varchar(191) NOT NULL UNIQUE,
  description text NOT NULL DEFAULT (''),
  services json NOT NULL DEFAULT ('[]'),
  image mediumtext NOT NULL DEFAULT (''),
  price int NOT NULL DEFAULT 0,
  duration_minutes int NOT NULL DEFAULT 90,
  base_guests int NOT NULL DEFAULT 6,
  max_guests int NOT NULL DEFAULT 20,
  extra_guest_fee int NOT NULL DEFAULT 0,
  featured tinyint(1) NOT NULL DEFAULT 0,
  active tinyint(1) NOT NULL DEFAULT 1,
  created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS addon_services (
  id varchar(36) PRIMARY KEY,
  name varchar(255) NOT NULL,
  name_am varchar(255) NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT (''),
  price int NOT NULL DEFAULT 0,
  active tinyint(1) NOT NULL DEFAULT 1,
  created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ceremony_bookings (
  id varchar(36) PRIMARY KEY,
  ref varchar(32) NOT NULL,
  user_id varchar(36) NOT NULL,
  package_id varchar(36) NULL,
  package_name varchar(255) NOT NULL,
  event_type varchar(32) NOT NULL,
  event_date varchar(10) NOT NULL,
  event_time varchar(5) NOT NULL,
  location text NOT NULL DEFAULT (''),
  guests int NOT NULL,
  addons json NOT NULL DEFAULT ('[]'),
  special_instructions text NOT NULL DEFAULT (''),
  base_price int NOT NULL DEFAULT 0,
  extras_total int NOT NULL DEFAULT 0,
  addons_total int NOT NULL DEFAULT 0,
  total_price int NOT NULL DEFAULT 0,
  status varchar(32) NOT NULL DEFAULT 'pending',
  attendant varchar(255) NOT NULL DEFAULT '',
  payment_status varchar(16) NOT NULL DEFAULT 'pending',
  payment_method varchar(32) NOT NULL DEFAULT 'cod',
  created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (package_id) REFERENCES ceremony_packages(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS orders (
  id varchar(36) PRIMARY KEY,
  ref varchar(32) NOT NULL,
  user_id varchar(36) NOT NULL,
  customer_name varchar(255) NOT NULL,
  phone varchar(32) NOT NULL,
  area varchar(128) NOT NULL,
  address_details text NOT NULL DEFAULT (''),
  notes text NOT NULL DEFAULT (''),
  subtotal int NOT NULL DEFAULT 0,
  delivery_fee int NOT NULL DEFAULT 0,
  discount int NOT NULL DEFAULT 0,
  promo_code varchar(64) NOT NULL DEFAULT '',
  total int NOT NULL DEFAULT 0,
  payment_method varchar(32) NOT NULL DEFAULT 'cod',
  payment_status varchar(16) NOT NULL DEFAULT 'pending',
  status varchar(32) NOT NULL DEFAULT 'pending',
  courier varchar(255) NOT NULL DEFAULT '',
  created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS order_items (
  id varchar(36) PRIMARY KEY,
  order_id varchar(36) NOT NULL,
  product_id varchar(36) NULL,
  name varchar(255) NOT NULL,
  image mediumtext NOT NULL DEFAULT (''),
  unit_price int NOT NULL,
  quantity int NOT NULL,
  variation json NOT NULL DEFAULT ('{}'),
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS addresses (
  id varchar(36) PRIMARY KEY,
  user_id varchar(36) NOT NULL,
  label varchar(64) NOT NULL DEFAULT 'Home',
  recipient varchar(255) NOT NULL,
  phone varchar(32) NOT NULL,
  area varchar(128) NOT NULL,
  details text NOT NULL DEFAULT (''),
  is_default tinyint(1) NOT NULL DEFAULT 0,
  created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS payments (
  id varchar(36) PRIMARY KEY,
  order_id varchar(36) NULL,
  booking_id varchar(36) NULL,
  user_id varchar(36) NULL,
  amount int NOT NULL,
  method varchar(32) NOT NULL,
  status varchar(16) NOT NULL DEFAULT 'pending',
  reference varchar(64) NOT NULL DEFAULT '',
  created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (booking_id) REFERENCES ceremony_bookings(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS deliveries (
  id varchar(36) PRIMARY KEY,
  order_id varchar(36) NOT NULL,
  area varchar(128) NOT NULL,
  fee int NOT NULL DEFAULT 0,
  address text NOT NULL DEFAULT (''),
  phone varchar(32) NOT NULL,
  status varchar(32) NOT NULL DEFAULT 'pending',
  courier varchar(255) NOT NULL DEFAULT '',
  notes text NOT NULL DEFAULT (''),
  updated_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS reviews (
  id varchar(36) PRIMARY KEY,
  user_id varchar(36) NULL,
  author_name varchar(255) NOT NULL,
  product_id varchar(36) NULL,
  package_id varchar(36) NULL,
  rating int NOT NULL,
  comment text NOT NULL DEFAULT (''),
  approved tinyint(1) NOT NULL DEFAULT 0,
  featured tinyint(1) NOT NULL DEFAULT 0,
  created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  FOREIGN KEY (package_id) REFERENCES ceremony_packages(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS notifications (
  id varchar(36) PRIMARY KEY,
  user_id varchar(36) NOT NULL,
  title varchar(255) NOT NULL,
  message text NOT NULL DEFAULT (''),
  type varchar(16) NOT NULL DEFAULT 'info',
  `read` tinyint(1) NOT NULL DEFAULT 0,
  created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS promotions (
  id varchar(36) PRIMARY KEY,
  code varchar(64) NOT NULL UNIQUE,
  type varchar(16) NOT NULL DEFAULT 'percent',
  value int NOT NULL,
  min_order int NOT NULL DEFAULT 0,
  active tinyint(1) NOT NULL DEFAULT 1,
  expires_at timestamp NULL DEFAULT NULL,
  created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS inventory_logs (
  id varchar(36) PRIMARY KEY,
  product_id varchar(36) NOT NULL,
  `change` int NOT NULL,
  reason varchar(255) NOT NULL DEFAULT '',
  created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS business_settings (
  `key` varchar(64) PRIMARY KEY,
  value json NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS contact_messages (
  id varchar(36) PRIMARY KEY,
  name varchar(255) NOT NULL,
  email varchar(191) NOT NULL,
  phone varchar(32) NOT NULL DEFAULT '',
  subject varchar(255) NOT NULL DEFAULT '',
  message text NOT NULL DEFAULT (''),
  handled tinyint(1) NOT NULL DEFAULT 0,
  created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;