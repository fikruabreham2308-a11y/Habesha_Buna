import { readFileSync } from "fs";
import { join } from "path";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import {
  users,
  productCategories,
  products,
  ceremonyPackages,
  addonServices,
  orders,
  orderItems,
  ceremonyBookings,
  payments,
  deliveries,
  reviews,
  notifications,
  promotions,
  inventoryLogs,
  businessSettings,
  addresses,
  isMysql,
} from "@/db/schema";
import { insertRow } from "@/lib/db-compat";
import { hashPassword } from "@/lib/auth";

const PG_CREATE_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id text PRIMARY KEY, name text NOT NULL, email text NOT NULL UNIQUE,
  password_hash text NOT NULL, phone text NOT NULL DEFAULT '',
  role text NOT NULL DEFAULT 'customer', active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS sessions (
  id text PRIMARY KEY, user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS password_resets (
  id text PRIMARY KEY, user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL, used boolean NOT NULL DEFAULT false
);
CREATE TABLE IF NOT EXISTS product_categories (
  id text PRIMARY KEY, name text NOT NULL, name_am text NOT NULL DEFAULT '',
  slug text NOT NULL UNIQUE, description text NOT NULL DEFAULT '',
  sort integer NOT NULL DEFAULT 0, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS products (
  id text PRIMARY KEY, category_id text REFERENCES product_categories(id) ON DELETE SET NULL,
  name text NOT NULL, name_am text NOT NULL DEFAULT '', slug text NOT NULL UNIQUE,
  description text NOT NULL DEFAULT '', origin text NOT NULL DEFAULT '',
  tasting_notes text NOT NULL DEFAULT '', price integer NOT NULL DEFAULT 0,
  image text NOT NULL DEFAULT '', stock integer NOT NULL DEFAULT 0,
  featured boolean NOT NULL DEFAULT false, active boolean NOT NULL DEFAULT true,
  options jsonb NOT NULL DEFAULT '{"weights":[],"roasts":[],"grinds":[],"sizes":[]}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS ceremony_packages (
  id text PRIMARY KEY, name text NOT NULL, name_am text NOT NULL DEFAULT '',
  slug text NOT NULL UNIQUE, description text NOT NULL DEFAULT '',
  services jsonb NOT NULL DEFAULT '[]'::jsonb, image text NOT NULL DEFAULT '',
  price integer NOT NULL DEFAULT 0, duration_minutes integer NOT NULL DEFAULT 90,
  base_guests integer NOT NULL DEFAULT 6, max_guests integer NOT NULL DEFAULT 20,
  extra_guest_fee integer NOT NULL DEFAULT 0, featured boolean NOT NULL DEFAULT false,
  active boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS addon_services (
  id text PRIMARY KEY, name text NOT NULL, name_am text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '', price integer NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS ceremony_bookings (
  id text PRIMARY KEY, ref text NOT NULL,
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  package_id text REFERENCES ceremony_packages(id) ON DELETE SET NULL,
  package_name text NOT NULL, event_type text NOT NULL, event_date text NOT NULL,
  event_time text NOT NULL, location text NOT NULL, guests integer NOT NULL,
  addons jsonb NOT NULL DEFAULT '[]'::jsonb, special_instructions text NOT NULL DEFAULT '',
  base_price integer NOT NULL DEFAULT 0, extras_total integer NOT NULL DEFAULT 0,
  addons_total integer NOT NULL DEFAULT 0, total_price integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'pending', attendant text NOT NULL DEFAULT '',
  payment_status text NOT NULL DEFAULT 'pending', payment_method text NOT NULL DEFAULT 'cod',
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS orders (
  id text PRIMARY KEY, ref text NOT NULL,
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  customer_name text NOT NULL, phone text NOT NULL, area text NOT NULL,
  address_details text NOT NULL, notes text NOT NULL DEFAULT '',
  subtotal integer NOT NULL DEFAULT 0, delivery_fee integer NOT NULL DEFAULT 0,
  discount integer NOT NULL DEFAULT 0, promo_code text NOT NULL DEFAULT '',
  total integer NOT NULL DEFAULT 0, payment_method text NOT NULL DEFAULT 'cod',
  payment_status text NOT NULL DEFAULT 'pending', status text NOT NULL DEFAULT 'pending',
  courier text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS order_items (
  id text PRIMARY KEY, order_id text NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id text REFERENCES products(id) ON DELETE SET NULL,
  name text NOT NULL, image text NOT NULL DEFAULT '', unit_price integer NOT NULL,
  quantity integer NOT NULL, variation jsonb NOT NULL DEFAULT '{}'::jsonb
);
CREATE TABLE IF NOT EXISTS addresses (
  id text PRIMARY KEY, user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  label text NOT NULL DEFAULT 'Home', recipient text NOT NULL, phone text NOT NULL,
  area text NOT NULL, details text NOT NULL, is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS payments (
  id text PRIMARY KEY, order_id text REFERENCES orders(id) ON DELETE CASCADE,
  booking_id text REFERENCES ceremony_bookings(id) ON DELETE CASCADE,
  user_id text REFERENCES users(id) ON DELETE SET NULL,
  amount integer NOT NULL, method text NOT NULL, status text NOT NULL DEFAULT 'pending',
  reference text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS deliveries (
  id text PRIMARY KEY, order_id text NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  area text NOT NULL, fee integer NOT NULL DEFAULT 0, address text NOT NULL,
  phone text NOT NULL, status text NOT NULL DEFAULT 'pending',
  courier text NOT NULL DEFAULT '', notes text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS reviews (
  id text PRIMARY KEY, user_id text REFERENCES users(id) ON DELETE SET NULL,
  author_name text NOT NULL, product_id text REFERENCES products(id) ON DELETE CASCADE,
  package_id text REFERENCES ceremony_packages(id) ON DELETE CASCADE,
  rating integer NOT NULL, comment text NOT NULL,
  approved boolean NOT NULL DEFAULT false, featured boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS notifications (
  id text PRIMARY KEY, user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title text NOT NULL, message text NOT NULL DEFAULT '', type text NOT NULL DEFAULT 'info',
  read boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS promotions (
  id text PRIMARY KEY, code text NOT NULL UNIQUE, type text NOT NULL DEFAULT 'percent',
  value integer NOT NULL, min_order integer NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true, expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS inventory_logs (
  id text PRIMARY KEY, product_id text NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  change integer NOT NULL, reason text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS business_settings (
  key text PRIMARY KEY, value jsonb NOT NULL
);
CREATE TABLE IF NOT EXISTS contact_messages (
  id text PRIMARY KEY, name text NOT NULL, email text NOT NULL,
  phone text NOT NULL DEFAULT '', subject text NOT NULL DEFAULT '',
  message text NOT NULL, handled boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
`;

const daysAgo = (n: number) => new Date(Date.now() - n * 86400_000);
const dateStr = (offset: number) =>
  new Date(Date.now() + offset * 86400_000).toISOString().slice(0, 10);
const ref = (p: string) =>
  `${p}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

export async function ensureDatabase() {
  const ddl = isMysql
    ? readFileSync(join(process.cwd(), "mysql", "schema.sql"), "utf8")
    : PG_CREATE_SQL;
  await db.execute(sql.raw(ddl));
  const existing = await db.select({ id: users.id }).from(users).limit(1);
  if (existing.length > 0) return;
  await seed();
}

async function seed() {
  // ---- Users ----
  const admin = await insertRow(users, {
    name: "Alem Tesfaye",
    email: "admin@habeshabuna.com",
    passwordHash: hashPassword("Admin123!"),
    phone: "+251911234567",
    role: "admin",
  });
  const customerData = [
    { name: "Selam Bekele", email: "selam@example.com", phone: "+251912345678" },
    { name: "Hanna Girma", email: "hanna@example.com", phone: "+251913456789" },
    { name: "Dawit Mekonnen", email: "dawit@example.com", phone: "+251914567890" },
  ];
  const custs = [];
  for (const c of customerData) {
    custs.push(await insertRow(users, { ...c, passwordHash: hashPassword("Customer123!") }));
  }

  // ---- Categories ----
  const catData = [
    { name: "Freshly Roasted Coffee Beans", nameAm: "ትኩስ የተጠበሰ ቡና", slug: "beans", sort: 1 },
    { name: "Ground Ethiopian Coffee", nameAm: "የተፈጨ ቡና", slug: "ground", sort: 2 },
    { name: "Traditional Prepared Coffee", nameAm: "የተዘጋጀ ቡና", slug: "prepared", sort: 3 },
    { name: "Coffee Ceremony Equipment", nameAm: "የቡና መሣሪያዎች", slug: "equipment", sort: 4 },
    { name: "Traditional Coffee Accessories", nameAm: "ባህላዊ አክሰሰሪዎች", slug: "accessories", sort: 5 },
    { name: "Popcorn & Kolo", nameAm: "ፋንዲሻ እና ቆሎ", slug: "snacks", sort: 6 },
    { name: "Coffee Gift Packages", nameAm: "የቡና ስጦታ ጥቅሎች", slug: "gifts", sort: 7 },
  ];
  const cats: Record<string, string> = {};
  for (const c of catData) {
    const row = await insertRow(productCategories, c);
    cats[c.slug] = row.id;
  }

  const W = (pairs: [string, number][]) =>
    pairs.map(([label, price]) => ({ label, price }));
  const roasts = ["Light", "Medium", "Dark"];
  const grinds = ["Whole Bean", "Jebena Fine", "Medium", "French Press"];

  const productData = [
    { slug: "yirgacheffe-grade-1", cat: "beans", name: "Yirgacheffe Grade 1 Coffee Beans", nameAm: "የይርጋጨፌ ቡና ፍሬ", price: 520, image: "/images/beans.jpg", stock: 120, featured: true, origin: "Yirgacheffe, Gedeo Zone", notes: "Jasmine, lemon zest, bergamot", desc: "Washed heirloom beans from the birthplace of coffee. Roasted to order in small batches every morning, floral and bright — the crown jewel of Ethiopian coffee.", options: { weights: W([["250g", 520], ["500g", 950], ["1kg", 1750]]), roasts, grinds, sizes: [] } },
    { slug: "sidamo-natural", cat: "beans", name: "Sidamo Natural Process Beans", nameAm: "የሲዳሞ ቡና ፍሬ", price: 470, image: "https://images.pexels.com/photos/19162213/pexels-photo-19162213.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200", stock: 90, featured: false, origin: "Sidamo, Bensa", notes: "Blueberry, dark chocolate, wine", desc: "Sun-dried on raised beds in the southern highlands. Naturally processed for a sweet, fruit-forward cup that shines in the jebena.", options: { weights: W([["250g", 470], ["500g", 880], ["1kg", 1620]]), roasts, grinds, sizes: [] } },
    { slug: "harar-longberry", cat: "beans", name: "Harar Longberry Beans", nameAm: "የሐረር ቡና ፍሬ", price: 560, image: "https://images.pexels.com/photos/30444143/pexels-photo-30444143.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200", stock: 70, featured: false, origin: "Harar, Eastern Highlands", notes: "Dried fruit, cocoa, warm spice", desc: "Ancient heirloom longberry cultivar from the walled city of Harar. Bold, complex and unmistakably Ethiopian.", options: { weights: W([["250g", 560], ["500g", 1050], ["1kg", 1950]]), roasts, grinds, sizes: [] } },
    { slug: "limu-washed", cat: "beans", name: "Limu Washed Beans", nameAm: "የሊሙ ቡና ፍሬ", price: 490, image: "https://images.pexels.com/photos/34258683/pexels-photo-34258683.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200", stock: 80, featured: false, origin: "Limu, Jimma Zone", notes: "Citrus, florals, clean sweet finish", desc: "Balanced and gentle with a rounded body — a wonderful everyday coffee for family ceremonies.", options: { weights: W([["250g", 490], ["500g", 920], ["1kg", 1700]]), roasts, grinds, sizes: [] } },
    { slug: "yirgacheffe-fine-ground", cat: "ground", name: "Yirgacheffe Jebena-Fine Ground", nameAm: "የተፈጨ የይርጋጨፌ ቡና", price: 500, image: "/images/ground.jpg", stock: 100, featured: false, origin: "Yirgacheffe", notes: "Floral, tea-like, bright", desc: "Ground extra-fine the traditional way, ready for your jebena. Freshly milled on the day of delivery.", options: { weights: W([["250g", 500], ["500g", 900]]), roasts: [], grinds: ["Jebena Fine", "Medium"], sizes: [] } },
    { slug: "sidamo-medium-ground", cat: "ground", name: "Sidamo Medium Ground Coffee", nameAm: "የተፈጨ የሲዳሞ ቡና", price: 460, image: "/images/ground.jpg", stock: 85, featured: false, origin: "Sidamo", notes: "Berry sweetness, smooth body", desc: "A versatile medium grind suited to jebena, moka pot or French press. Sweet and aromatic.", options: { weights: W([["250g", 460], ["500g", 850]]), roasts: [], grinds: ["Jebena Fine", "Medium", "French Press"], sizes: [] } },
    { slug: "fresh-jebena-brew", cat: "prepared", name: "Fresh Jebena Brew (1 Litre)", nameAm: "ትኩስ የጀበና ቡና", price: 350, image: "/images/package-basic.jpg", stock: 40, featured: false, origin: "Brewed in Addis Ababa", notes: "Rich, traditional, full-bodied", desc: "Hot traditionally-brewed coffee delivered in a clay jebena, ready to pour. Serves about 6 sini cups. Available within Addis Ababa.", options: { weights: [], roasts: [], grinds: [], sizes: [] } },
    { slug: "handcrafted-jebena", cat: "equipment", name: "Handcrafted Clay Jebena", nameAm: "በእጅ የተሠራ ጀበና", price: 1200, image: "/images/jebena.jpg", stock: 25, featured: true, origin: "Handmade by local potters", notes: "", desc: "The iconic black clay pot, shaped and fired by Ethiopian artisans. Seasoned and ready for brewing over charcoal.", options: { weights: W([["Standard", 1200], ["Large", 1500]]), roasts: [], grinds: [], sizes: [] } },
    { slug: "rekebot-stand", cat: "equipment", name: "Woven Rekebot Serving Stand", nameAm: "ረከቦት", price: 2500, image: "/images/sini.jpg", stock: 12, featured: false, origin: "Handwoven in Ethiopia", notes: "", desc: "A beautifully handwoven rekebot tray stand that holds your jebena and sini cups — the heart of the ceremony table.", options: { weights: [], roasts: [], grinds: [], sizes: [] } },
    { slug: "sini-cups-set", cat: "accessories", name: "Hand-Painted Sini Cups Set", nameAm: "የስኒ ስብስብ", price: 750, image: "/images/sini.jpg", stock: 40, featured: false, origin: "Hand-painted porcelain", notes: "", desc: "Delicate handleless cups with traditional gold and green motifs. The proper way to serve Abol, Tona and Baraka.", options: { weights: W([["Set of 6", 750], ["Set of 12", 1400]]), roasts: [], grinds: [], sizes: [] } },
    { slug: "kolo-popcorn-bundle", cat: "snacks", name: "Kolo & Popcorn Ceremony Bundle", nameAm: "ቆሎ እና ፋንዲሻ", price: 300, image: "/images/kolo.jpg", stock: 150, featured: true, origin: "Roasted barley, chickpeas, peanuts", notes: "", desc: "Crunchy roasted barley kolo with peanuts and chickpeas, plus fluffy fresh popcorn — the classic ceremony companions.", options: { weights: W([["500g", 300], ["1kg", 520]]), roasts: [], grinds: [], sizes: [] } },
    { slug: "buna-gift-box", cat: "gifts", name: "Habesha Buna Gift Box", nameAm: "የቡና ስጦታ ሳጥን", price: 1850, image: "/images/package-premium.jpg", stock: 30, featured: true, origin: "Curated in Addis Ababa", notes: "", desc: "500g of Yirgacheffe beans, two hand-painted sini cups, kolo and frankincense in a handwoven keepsake box. A gift of blessings.", options: { weights: [], roasts: [], grinds: [], sizes: [] } },
    { slug: "incense-set", cat: "accessories", name: "Frankincense & Incense Set", nameAm: "የዕጣን ስብስብ", price: 280, image: "/images/package-traditional.jpg", stock: 60, featured: false, origin: "Boswellia resin, Ethiopian highlands", notes: "", desc: "Natural frankincense resin with a small clay burner. Its sweet smoke completes the ceremony atmosphere.", options: { weights: [], roasts: [], grinds: [], sizes: [] } },
  ];
  const prods: Record<string, { id: string; name: string; price: number; image: string; options: { weights: { label: string; price: number }[] } }> = {};
  for (const p of productData) {
    const row = await insertRow(products, {
      categoryId: cats[p.cat], name: p.name, nameAm: p.nameAm, slug: p.slug,
      description: p.desc, origin: p.origin, tastingNotes: p.notes,
      price: p.price, image: p.image, stock: p.stock, featured: p.featured,
      options: p.options,
    });
    prods[p.slug] = { id: row.id, name: row.name, price: row.price, image: row.image, options: row.options as { weights: { label: string; price: number }[] } };
    await db.insert(inventoryLogs).values({ productId: row.id, change: p.stock, reason: "Initial stock" });
  }

  // ---- Ceremony packages ----
  const pkgData = [
    { slug: "basic-buna", name: "Basic Buna Ceremony", nameAm: "መሠረታዊ የቡና ሥነ ሥርዓት", price: 2500, image: "/images/package-basic.jpg", duration: 90, base: 6, max: 12, extra: 150, featured: false, desc: "An intimate ceremony for family and close friends. Our attendant brews three full rounds in a clay jebena and serves with popcorn and kolo.", services: ["Clay jebena brewing", "Three traditional rounds", "Sini cups & rekebot", "Popcorn & kolo", "One ceremony attendant"] },
    { slug: "traditional-ceremony", name: "Traditional Ethiopian Coffee Ceremony", nameAm: "ባህላዊ የቡና ሥነ ሥርዓት", price: 4500, image: "/images/package-traditional.jpg", duration: 120, base: 10, max: 25, extra: 180, featured: true, desc: "The complete experience: green beans washed and roasted at your venue, ground by mukecha, brewed in the jebena and served with incense and fresh grass.", services: ["Live roasting of green beans", "Traditional grinding", "Full three rounds", "Frankincense & ketema grass", "Popcorn & kolo", "Attendant in traditional dress"] },
    { slug: "premium-ceremony", name: "Premium Coffee Ceremony", nameAm: "ፕሪሚየም የቡና ሥነ ሥርዓት", price: 8500, image: "/images/package-premium.jpg", duration: 150, base: 20, max: 50, extra: 200, featured: true, desc: "An elevated ceremony with decorated rekebot, fine porcelain sini, fresh flowers and two attendants — perfect for hosting distinguished guests.", services: ["Premium decorated setup", "Fine gold-rimmed sini cups", "Fresh flowers & ketema", "Frankincense service", "Full snack spread", "Two attendants in traditional dress"] },
    { slug: "wedding-event", name: "Wedding & Special Event Ceremony", nameAm: "የሠርግ እና ልዩ ዝግጅት", price: 15000, image: "/images/package-wedding.jpg", duration: 180, base: 40, max: 150, extra: 150, featured: true, desc: "A grand buna corner for weddings and large celebrations, with two jebena stations, full floral décor and a dedicated team from setup to Baraka.", services: ["Two jebena stations", "Full wedding décor", "Three ceremony attendants", "Photo corner setup", "Flowers, ketema & candles", "Premium snack spread"] },
  ];
  const pkgs: Record<string, { id: string; name: string; price: number }> = {};
  for (const p of pkgData) {
    const row = await insertRow(ceremonyPackages, {
      name: p.name, nameAm: p.nameAm, slug: p.slug, description: p.desc,
      services: p.services, image: p.image, price: p.price,
      durationMinutes: p.duration, baseGuests: p.base, maxGuests: p.max,
      extraGuestFee: p.extra, featured: p.featured,
    });
    pkgs[p.slug] = { id: row.id, name: row.name, price: row.price };
  }

  // ---- Add-on services ----
  const addonData = [
    { name: "Extra Jebena Station", nameAm: "ተጨማሪ የጀበና ጣቢያ", price: 800, description: "A second brewing station so guests never wait." },
    { name: "Masinko Live Music", nameAm: "የማሲንቆ ሙዚቃ", price: 2500, description: "A traditional masinko player for authentic ambiance." },
    { name: "Fresh Flower Décor", nameAm: "የአበባ ጌጥ", price: 1200, description: "Fresh roses and seasonal flowers for the ceremony corner." },
    { name: "Extra Hour of Service", nameAm: "ተጨማሪ አንድ ሰዓት", price: 900, description: "Keep the ceremony going with an additional hour." },
    { name: "Honey & Sugar Service", nameAm: "ማር እና ስኳር", price: 350, description: "Wildflower honey and traditional sugar service." },
    { name: "Ceremony Photography", nameAm: "ፎቶግራፍ", price: 3000, description: "A professional photographer captures your ceremony." },
  ];
  const addons = [];
  for (const a of addonData) {
    addons.push(await insertRow(addonServices, a));
  }

  // ---- Settings ----
  const settingsData: Record<string, unknown> = {
    deliveryAreas: [
      { name: "Bole", fee: 150 }, { name: "Piassa", fee: 120 },
      { name: "Kazanchis", fee: 130 }, { name: "Sarbet", fee: 160 },
      { name: "Megenagna", fee: 140 }, { name: "CMC", fee: 180 },
      { name: "Ayat", fee: 200 }, { name: "Store Pickup (Bole Road)", fee: 0 },
    ],
    workingHours: [
      { days: "Monday – Saturday", hours: "7:00 AM – 9:00 PM" },
      { days: "Sunday", hours: "8:00 AM – 8:00 PM" },
    ],
    paymentMethods: [
      { id: "cod", name: "Cash on Delivery", nameAm: "በእጅ ክፍያ", enabled: true },
      { id: "telebirr", name: "telebirr", enabled: true, note: "Sandbox demo" },
      { id: "cbebirr", name: "CBE Birr", enabled: false, note: "Coming soon" },
    ],
    contact: {
      phone: "+251 911 234 567", email: "hello@habeshabuna.com",
      address: "Bole Road, Addis Ababa, Ethiopia",
      facebook: "https://facebook.com/habeshabuna",
      instagram: "https://instagram.com/habeshabuna",
      telegram: "https://t.me/habeshabuna",
      youtube: "https://youtube.com/@habeshabuna",
    },
    bookingBlockedDates: [] as string[],
    bookingCapacityPerDay: 3,
    cancellationHours: 48,
    freeDeliveryThreshold: 3000,
  };
  for (const [key, value] of Object.entries(settingsData)) {
    await db.insert(businessSettings).values({ key, value });
  }

  // ---- Promotions ----
  await db.insert(promotions).values([
    { code: "BUNA10", type: "percent", value: 10, minOrder: 1000 },
    { code: "WELCOME200", type: "fixed", value: 200, minOrder: 1500 },
  ]);

  // ---- Address for demo customer ----
  await db.insert(addresses).values({
    userId: custs[0].id, label: "Home", recipient: "Selam Bekele",
    phone: "+251912345678", area: "Bole", details: "Bole Medhanialem, behind Edna Mall, blue gate",
    isDefault: true,
  });

  // ---- Order history ----
  const orderSpecs: { u: number; days: number; items: [string, number, number][]; status: string; area: string; fee: number }[] = [
    { u: 0, days: 68, items: [["yirgacheffe-grade-1", 2, 1], ["kolo-popcorn-bundle", 1, 0]], status: "delivered", area: "Bole", fee: 150 },
    { u: 1, days: 55, items: [["buna-gift-box", 1, 0]], status: "delivered", area: "Sarbet", fee: 160 },
    { u: 2, days: 47, items: [["handcrafted-jebena", 1, 0], ["sini-cups-set", 1, 0]], status: "delivered", area: "CMC", fee: 180 },
    { u: 0, days: 34, items: [["sidamo-natural", 1, 1], ["incense-set", 2, 0]], status: "delivered", area: "Bole", fee: 150 },
    { u: 1, days: 26, items: [["yirgacheffe-fine-ground", 2, 1]], status: "delivered", area: "Kazanchis", fee: 130 },
    { u: 2, days: 18, items: [["harar-longberry", 1, 2]], status: "delivered", area: "Megenagna", fee: 140 },
    { u: 0, days: 12, items: [["rekebot-stand", 1, 0], ["sini-cups-set", 1, 1]], status: "delivered", area: "Bole", fee: 150 },
    { u: 1, days: 6, items: [["limu-washed", 2, 1], ["kolo-popcorn-bundle", 2, 1]], status: "delivered", area: "Piassa", fee: 120 },
    { u: 2, days: 2, items: [["fresh-jebena-brew", 2, 0], ["kolo-popcorn-bundle", 1, 0]], status: "out_for_delivery", area: "Ayat", fee: 200 },
    { u: 0, days: 1, items: [["buna-gift-box", 1, 0], ["incense-set", 1, 0]], status: "preparing", area: "Bole", fee: 150 },
    { u: 1, days: 0, items: [["yirgacheffe-grade-1", 1, 2]], status: "pending", area: "Sarbet", fee: 160 },
    { u: 2, days: 0, items: [["sidamo-medium-ground", 2, 1], ["kolo-popcorn-bundle", 1, 0]], status: "pending", area: "CMC", fee: 180 },
  ];
  for (const s of orderSpecs) {
    const u = custs[s.u];
    let subtotal = 0;
    const itemRows = s.items.map(([slug, qty, wIdx]) => {
      const p = prods[slug];
      const w = p.options.weights[wIdx];
      const unit = w ? w.price : p.price;
      subtotal += unit * qty;
      return { productId: p.id, name: p.name, image: p.image, unitPrice: unit, quantity: qty, variation: w ? { weight: w.label } : {} };
    });
    const total = subtotal + s.fee;
    const paid = s.status === "delivered";
    const created = daysAgo(s.days);
    const o = await insertRow(orders, {
      ref: ref("HB"), userId: u.id, customerName: u.name, phone: u.phone,
      area: s.area, addressDetails: `${s.area}, Addis Ababa`, subtotal,
      deliveryFee: s.fee, total, status: s.status,
      paymentStatus: paid ? "paid" : "pending", paymentMethod: "cod",
      courier: s.status === "out_for_delivery" ? "Bereket A." : "",
      createdAt: created, updatedAt: created,
    });
    for (const it of itemRows) await db.insert(orderItems).values({ ...it, orderId: o.id });
    await db.insert(payments).values({ orderId: o.id, userId: u.id, amount: total, method: "cod", status: paid ? "paid" : "pending", createdAt: created });
    await db.insert(deliveries).values({ orderId: o.id, area: s.area, fee: s.fee, address: `${s.area}, Addis Ababa`, phone: u.phone, status: s.status, courier: s.status === "out_for_delivery" ? "Bereket A." : "", updatedAt: created });
  }

  // ---- Booking history ----
  const bookingSpecs = [
    { u: 0, pkg: "traditional-ceremony", offset: -30, status: "completed", guests: 12, type: "family", paid: true },
    { u: 1, pkg: "wedding-event", offset: -21, status: "completed", guests: 80, type: "wedding", paid: true },
    { u: 2, pkg: "basic-buna", offset: -9, status: "completed", guests: 8, type: "birthday", paid: true },
    { u: 0, pkg: "premium-ceremony", offset: 5, status: "confirmed", guests: 24, type: "business", paid: true },
    { u: 1, pkg: "traditional-ceremony", offset: 9, status: "attendant_assigned", guests: 15, type: "cultural", paid: false },
    { u: 2, pkg: "basic-buna", offset: 3, status: "pending", guests: 6, type: "family", paid: false },
  ];
  for (const b of bookingSpecs) {
    const u = custs[b.u];
    const pkg = pkgs[b.pkg];
    const pkgRow = pkgData.find((p) => p.slug === b.pkg)!;
    const extras = Math.max(0, b.guests - pkgRow.base) * pkgRow.extra;
    const chosen = b.type === "wedding" ? [addons[2], addons[5]] : b.type === "cultural" ? [addons[1]] : [];
    const addonsTotal = chosen.reduce((s, a) => s + a.price, 0);
    const total = pkg.price + extras + addonsTotal;
    const created = daysAgo(Math.max(0, -b.offset + 7));
    const bk = await insertRow(ceremonyBookings, {
      ref: ref("BK"), userId: u.id, packageId: pkg.id, packageName: pkg.name,
      eventType: b.type, eventDate: dateStr(b.offset), eventTime: "15:00",
      location: `${["Bole", "Sarbet", "CMC"][b.u]}, Addis Ababa`, guests: b.guests,
      addons: chosen.map((a) => ({ id: a.id, name: a.name, price: a.price })),
      basePrice: pkg.price, extrasTotal: extras, addonsTotal, totalPrice: total,
      status: b.status, attendant: b.status === "attendant_assigned" || b.status === "completed" ? "Marta Hailu" : "",
      paymentStatus: b.paid ? "paid" : "pending",
      createdAt: created, updatedAt: created,
    });
    await db.insert(payments).values({ bookingId: bk.id, userId: u.id, amount: total, method: "cod", status: b.paid ? "paid" : "pending", createdAt: created });
  }

  // ---- Reviews & testimonials ----
  await db.insert(reviews).values([
    { authorName: "Meriam Alemu", rating: 5, comment: "The ceremony brought our whole family together. Watching the beans roast, the smell of incense — my grandmother said it was exactly like her childhood in Gondar.", approved: true, featured: true },
    { authorName: "Yonas & Liya", rating: 5, comment: "Our wedding guests still talk about the buna corner. The team was graceful, professional and so beautifully dressed. Baraka indeed!", approved: true, featured: true, packageId: pkgs["wedding-event"].id },
    { authorName: "Sara Tadesse", rating: 5, comment: "The Yirgacheffe beans are the freshest I have found in Addis. Roasted the same morning they arrived — you can taste the difference.", approved: true, featured: true, productId: prods["yirgacheffe-grade-1"].id },
    { authorName: "Daniel Kebede", rating: 4, comment: "Professional attendants, a beautiful rekebot and three perfect rounds. Our office cultural day was a great success.", approved: true, featured: true, packageId: pkgs["traditional-ceremony"].id },
    { authorName: "Helen Moges", rating: 5, comment: "Ordering kolo, popcorn and beans together is so convenient. Delivery to Bole was fast and everything was packed with care.", approved: true, featured: true },
    { authorName: "Abraham Girma", rating: 5, comment: "From the washing of the beans to the final Baraka round, every step felt authentic. This is our heritage, beautifully shared.", approved: true, featured: true },
    { authorName: "Ruth Haile", rating: 5, comment: "Lovely floral aroma and clean taste. The jebena-fine grind is perfect.", approved: true, productId: prods["yirgacheffe-fine-ground"].id },
    { authorName: "Samuel Desta", rating: 4, comment: "Beautiful craftsmanship on the jebena. Brews wonderfully over charcoal.", approved: true, productId: prods["handcrafted-jebena"].id },
    { authorName: "Bethlehem Assefa", rating: 5, comment: "The gift box made my mother cry happy tears. Everything felt so thoughtful.", approved: true, productId: prods["buna-gift-box"].id },
  ]);

  // ---- Notifications ----
  await db.insert(notifications).values([
    { userId: custs[0].id, title: "Welcome to Habesha Buna!", message: "Enjoy 10% off your first order over Br 1,000 with code BUNA10.", type: "promo" },
    { userId: custs[0].id, title: "Booking confirmed", message: "Your Premium Coffee Ceremony has been confirmed. We look forward to serving you.", type: "booking" },
    { userId: admin.id, title: "New orders received", message: "Two new coffee orders are awaiting confirmation.", type: "order" },
    { userId: admin.id, title: "New booking request", message: "A Basic Buna Ceremony request is awaiting review.", type: "booking" },
  ]);
}